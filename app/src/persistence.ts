import type { Project, ProjectPresentation, Workspace } from './domain/model';
import { assertProjectSchema, folded } from './domain/model';
import type { HardwareProfile } from './domain/hardware';

export const databaseName = 'play-route.local.v1';
export const emptyWorkspace = (): Workspace => ({ pages: {}, views: {} });

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Local storage is unavailable.'));
  });
}
function completed(transaction: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error('Local storage could not finish writing.'));
  });
}

export class LocalProjects {
  private constructor(private readonly database: IDBDatabase) {}

  static async open(factory: IDBFactory = indexedDB, name = databaseName) {
    const request = factory.open(name, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('projects', { keyPath: 'id' });
      request.result.createObjectStore('settings');
    };
    const database = await requestResult(request);
    database.onversionchange = () => database.close();
    return new LocalProjects(database);
  }
  close() { this.database.close(); }

  async list(): Promise<Project[]> {
    return requestResult(this.database.transaction('projects').objectStore('projects').getAll()) as Promise<Project[]>;
  }
  async workspace(): Promise<Workspace> {
    const value = await requestResult(this.database.transaction('settings').objectStore('settings').get('workspace')) as Workspace | undefined;
    return value && typeof value === 'object' && value.views && value.pages ? value : emptyWorkspace();
  }
  async profiles(): Promise<HardwareProfile[]> {
    const value=await requestResult(this.database.transaction('settings').objectStore('settings').get('equipment-profiles'));
    return Array.isArray(value)?value:[];
  }
  async writeProfile(change:{profile:HardwareProfile; expected:number|null}|{id:string; expected:number}):Promise<HardwareProfile[]> {
    const stores='profile' in change?['settings']:['settings','projects'];
    const tx=this.database.transaction(stores,'readwrite');
    const settled=completed(tx);
    const store=tx.objectStore('settings');
    const request=store.get('equipment-profiles');
    let outcome:HardwareProfile[]=[];
    let error:unknown;
    const abort=(reason:unknown)=>{error=reason;tx.abort();};
    request.onsuccess=()=>{
      try {
        const current:HardwareProfile[]=Array.isArray(request.result)?request.result:[];
        const key='profile' in change?change.profile.id:change.id;
        const old=current.find(item=>item.id===key);
        if((old?.version??null)!==change.expected) throw new Error('The saved profile changed in another tab. Reload the page and try again.');
        outcome=current.filter(item=>item.id!==key);
        const write=()=>store.put(outcome,'equipment-profiles');
        if('profile' in change) {
          const {profile}=change;
          if(!['custom','workstation'].includes(profile.kind)||(profile.kind==='workstation'&&!profile.workstation)||profile.version!==(change.expected??0)+1) throw new Error('The profile revision is invalid.');
          if(outcome.some(item=>folded(item.name)===folded(profile.name))) throw new Error('A profile already uses this name. Enter a unique name.');
          if(outcome.length>=500) throw new Error('My Equipment can contain up to 500 profiles.');
          outcome.push(profile);write();
        } else if(old?.kind==='workstation') write();
        else {
          const projects=tx.objectStore('projects').getAll();
          projects.onsuccess=()=>{
            if((projects.result as Project[]).some(project=>project.pages?.some(page=>page.devices?.some(device=>device.hardware?.profileId===key)))) {
              abort(new Error('This profile is used in a saved project.'));return;
            }
            write();
          };
        }
      } catch(reason){abort(reason);}
    };
    try {await settled;} catch(reason){throw error??reason;}
    return outcome;
  }
  async saveWorkspace(update: { pages?: Record<string, string>; views?: Workspace['views']; presentation?:{id:string;value:ProjectPresentation} }) {
    const tx = this.database.transaction('settings', 'readwrite');
    const settled = completed(tx);
    const store = tx.objectStore('settings');
    const request = store.get('workspace');
    request.onsuccess = () => {
      const current = (request.result as Workspace | undefined) ?? emptyWorkspace();
      const edited=update.presentation;
      const prior=edited?current.presentation?.[edited.id]:undefined;
      const presentation=edited?{...current.presentation,[edited.id]:{...prior,...edited.value,modes:{...prior?.modes,...edited.value.modes}}}:current.presentation;
      store.put({ pages: { ...current.pages, ...update.pages }, views: { ...current.views, ...update.views }, presentation }, 'workspace');
    };
    await settled;
  }

  async save(project: Project, expected: number | null) {
    assertProjectSchema(project.schemaVersion);
    const tx = this.database.transaction('projects', 'readwrite');
    const settled = completed(tx);
    const store = tx.objectStore('projects');
    let conflict = false;
    const request = store.get(project.id);
    let writeError: unknown;
    request.onsuccess = () => {
      const current = request.result as Project | undefined;
      if ((current?.revision ?? null) !== expected) {
        conflict = true;
        tx.abort();
        return;
      }
      try {
        if (current) {
          assertProjectSchema(current.schemaVersion);
          if (current.schemaVersion > project.schemaVersion) throw new Error('This project cannot be saved in an older format.');
        }
        store.put(project);
      } catch (error) { writeError = error; tx.abort(); }
    };
    try { await settled; } catch (error) {
      if (conflict) throw new Error('Another tab saved this project. Download this copy to keep your changes.');
      throw writeError ?? error;
    }
  }
}
