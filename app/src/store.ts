import { create } from 'zustand';
import { applyCommand, nextRevision, type Command } from './domain/commands';
import { newProject, UnsupportedProjectSchema, type Project, type ProjectPresentation, type Theme, type View, type Workspace } from './domain/model';
import { boundedView } from './domain/geometry';
import { decodeHardwareProfile, decodeProject } from './domain/portable';
import type { HardwareProfile } from './domain/hardware';
import { emptyWorkspace, LocalProjects } from './persistence';

type SaveStatus = 'saving' | 'saved' | 'memory';
type History = { past: Project[]; future: Project[] };
type State = {
  ready: boolean; storageProblem: string; projects: Project[]; workspace: Workspace; theme: Theme; equipment:HardwareProfile[];
  writeEquipment: (change:{profile:HardwareProfile;expected:number|null}|{id:string;expected:number})=>Promise<void>;
  badges: Record<string, SaveStatus>; failures: Record<string, string>; history: Record<string, History>;
  start: () => Promise<void>; createProject: (seed?: Project) => Project;
  command: (projectId: string, action: Command) => Project;
  choosePage: (projectId: string, pageId: string) => void; view: (pageId: string, view: View) => void;
  present: (projectId:string,value:ProjectPresentation)=>Promise<void>;
  setTheme: (theme: Theme) => void; rewind: (projectId: string, reverse: boolean) => void;
};

const queues = new Map<string, Promise<void>>();
const failedWrites = new Set<string>();
const blankHistory: History = { past: [], future: [] };
let repository: LocalProjects | undefined;
let startup: Promise<void> | undefined;

function readTheme(): Theme {
  try {
    const value = localStorage.getItem('play-route.theme');
    return value === 'dark' || value === 'light' || value === 'graphite' || value === 'olive' || value === 'system' ? value : 'dark';
  } catch { return 'system'; }
}
function persist(project: Project, base: number | null) {
  const repo = repository;
  if (!repo || failedWrites.has(project.id)) return;
  const previous = queues.get(project.id) ?? Promise.resolve();
  const pending = previous.then(async () => {
    if (failedWrites.has(project.id)) return;
    try {
      await repo.save(project, base);
      const state = usePlayRoute.getState();
      if (state.projects.find(p => p.id === project.id)?.revision === project.revision) {
        usePlayRoute.setState({ badges: { ...state.badges, [project.id]: 'saved' } });
      }
    } catch (error) {
      failedWrites.add(project.id);
      usePlayRoute.setState(state => ({
        badges: { ...state.badges, [project.id]: 'memory' },
        failures: { ...state.failures, [project.id]: error instanceof Error ? error.message : 'Storage could not save this revision.' },
      }));
    }
  });
  queues.set(project.id, pending);
  void pending.finally(() => { if (queues.get(project.id) === pending) queues.delete(project.id); });
}
const toBadge = (project: Project): SaveStatus => repository && !failedWrites.has(project.id) ? 'saving' : 'memory';
const replaceProject = (projects: Project[], next: Project) => projects.map(project => project.id === next.id ? next : project);

export const usePlayRoute = create<State>((set, get) => ({
  ready: false, storageProblem: '', projects: [], workspace: emptyWorkspace(), theme: readTheme(), equipment:[],
  badges: {}, failures: {}, history: {},
  start() {
    startup ??= (async () => {
      try {
        repository = await LocalProjects.open();
        const [records, workspace, savedEquipment] = await Promise.all([repository.list(), repository.workspace(),repository.profiles()]);
        const projects: Project[] = [];
        let invalid = false, unsupported = false;
        for (const raw of records) {
          try { projects.push(decodeProject(raw)); }
          catch(error) {
            if(error instanceof UnsupportedProjectSchema) unsupported=true;
            else invalid=true;
          }
        }
        const equipment=savedEquipment.flatMap(raw=>{try {return [decodeHardwareProfile(raw)];} catch {return [];}});
        set({ ready: true, workspace, projects, equipment, badges: Object.fromEntries(projects.map(project => [project.id, 'saved'])),
          storageProblem: [
            unsupported?'A saved project uses an unsupported version. Its data was kept. Open it with a compatible editor.':'',
            invalid?'A saved project could not be read. Other local projects remain available.':'',
          ].filter(Boolean).join(' ') });
      } catch {
        repository?.close();
        repository = undefined;
        set({ ready: true, storageProblem: 'Browser storage is unavailable. Download a backup before closing this tab.' });
      }
    })();
    return startup;
  },
  async writeEquipment(change) {
    if(!repository) throw new Error('Local storage is unavailable. You can export the profile before leaving.');
    if('id' in change&&get().equipment.find(item=>item.id===change.id)?.kind!=='workstation'&&get().projects.some(project=>project.pages.some(page=>page.devices.some(device=>device.hardware?.profileId===change.id)))) throw new Error('This profile is used in an open project.');
    const equipment=await repository.writeProfile(change);
    set({equipment});
  },
  createProject(seed) {
    const project = seed ?? newProject();
    set(state => ({ projects: [...state.projects, project], badges: { ...state.badges, [project.id]: toBadge(project) } }));
    persist(project, null);
    return project;
  },
  command(projectId, action) {
    const state = get();
    const current = state.projects.find(project => project.id === projectId);
    if (!current) throw new Error('The project is no longer open.');
    const updated = applyCommand(current, action);
    if (updated === current) return updated;
    const history = state.history[projectId] ?? blankHistory;
    set({
      projects: replaceProject(state.projects, updated), badges: { ...state.badges, [projectId]: toBadge(updated) },
      history: { ...state.history, [projectId]: { past: [...history.past.slice(-39), current], future: [] } },
    });
    persist(updated, current.revision);
    return updated;
  },
  rewind(projectId, reverse) {
    const state = get();
    const current = state.projects.find(project => project.id === projectId);
    const history = state.history[projectId] ?? blankHistory;
    const source = reverse ? history.past : history.future;
    const previous = source.at(-1);
    if (!current || !previous) return;
    const updated = nextRevision(current, previous);
    const pair = reverse
      ? { past: source.slice(0, -1), future: [...history.future, current] }
      : { past: [...history.past, current], future: source.slice(0, -1) };
    set({
      projects: replaceProject(state.projects, updated), badges: { ...state.badges, [projectId]: toBadge(updated) },
      history: { ...state.history, [projectId]: pair },
    });
    persist(updated, current.revision);
  },
  choosePage(projectId, pageId) {
    const pages = { [projectId]: pageId };
    set(state => ({ workspace: { ...state.workspace, pages: { ...state.workspace.pages, ...pages } } }));
    void repository?.saveWorkspace({ pages }).catch(() => {});
  },
  view(pageId, value) {
    const views = { [pageId]: boundedView(value) };
    set(state => ({ workspace: { ...state.workspace, views: { ...state.workspace.views, ...views } } }));
    void repository?.saveWorkspace({ views }).catch(() => {});
  },
  async present(projectId,value) {
    set(state=>{
      const prior=state.workspace.presentation?.[projectId];
      return {workspace:{...state.workspace,presentation:{...state.workspace.presentation,[projectId]:{...prior,...value,modes:{...prior?.modes,...value.modes}}}}};
    });
    if(!repository)throw new Error('Display preferences could not be saved here.');
    await repository.saveWorkspace({presentation:{id:projectId,value}});
  },
  setTheme(theme) {
    set({ theme });
    try { localStorage.setItem('play-route.theme', theme); } catch {}
    if (theme === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  },
}));
