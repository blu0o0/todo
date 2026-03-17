import { Injectable } from '@angular/core';
import { Storage } from '@ionic/storage-angular';
import { Todo } from './todo';

@Injectable({
  providedIn: 'root'
})
export class TodoService {
  private storageKey = 'todos';
  private todos: Todo[] = [];
  private _storage: Storage | null = null;
  private ready!: Promise<void>;

  constructor(private storage: Storage) {
    this.ready = this.init();
  }

  private async init() {
    const store = await this.storage.create();
    this._storage = store;
    const saved = await this._storage.get(this.storageKey);
    this.todos = saved || [];
  }

  private async ensureReady() {
    await this.ready;
  }

  async loadTodos(): Promise<Todo[]> {
    await this.ensureReady();
    const data = await this._storage?.get(this.storageKey);
    this.todos = data || [];
    return this.getSortedTodos();
  }

async loadTodosByList(list: number): Promise<Todo[]> {
  const allTodos = await this.loadTodos(); // loads everything from storage
  if (list === 0) return allTodos;         // tab 0 = show all
  return allTodos.filter(t => t.list === list); // only show todos of that tab
}


  

  private async saveTodos() {
    await this.ensureReady();
    return this._storage?.set(this.storageKey, this.todos);
  }

  
async addTodo(text: string, list: number = 0): Promise<Todo> {
  await this.ensureReady();
  const newTodo: Todo = {
    id: Date.now(),
    text,
    finished: false,
    important: false,
    createdAt: Date.now(),
    list  // <-- required now
  };
  this.todos.unshift(newTodo);
  await this.saveTodos();

  return newTodo; // <--- return the created todo
}


  

  async toggleFinished(todoId: number) {
    const todo = this.todos.find(t => t.id === todoId);
    if (!todo) return;
    todo.finished = !todo.finished;
    await this.saveTodos();
  }

  async toggleImportant(todoId: number) {
    const todo = this.todos.find(t => t.id === todoId);
    if (!todo) return;
    todo.important = !todo.important;
    await this.saveTodos();
  }

  async updateTodoText(todoId: number, text: string) {
    const todo = this.todos.find(t => t.id === todoId);
    if (!todo) return;
    todo.text = text;
    await this.saveTodos();
  }
   // gggggggggg
  async addTodoObject(todo: Todo) {
  this.todos.unshift(todo); // restore at the top
  await this.saveTodos();
}


  async removeTodo(todoId: number) {
    this.todos = this.todos.filter(t => t.id !== todoId);
    await this.saveTodos();
  }

  private getSortedTodos(): Todo[] {
    const active = this.todos
      .filter(t => !t.finished)
      .sort((a, b) => {
        if (a.important && !b.important) return -1;
        if (!a.important && b.important) return 1;
        return b.createdAt! - a.createdAt!;
      });

    const finished = this.todos
      .filter(t => t.finished)
      .sort((a, b) => {
        if (a.important && !b.important) return -1;
        if (!a.important && b.important) return 1;
        return b.createdAt! - a.createdAt!;
      });

    return [...active, ...finished];
  }
  private tabKey = 'tabTitles';
  
async saveTabTitles(tabs: any[]) {
  await this.ensureReady();
  await this._storage?.set(this.tabKey, tabs);
}

async loadTabTitles(): Promise<any[]> {
  await this.ensureReady();
  return (await this._storage?.get(this.tabKey)) || [];
}

// ================= Last Opened Tab =================
private lastTabKey = 'lastOpenedTab';

async saveLastTab(tab: number) {
  await this.ensureReady();
  await this._storage?.set(this.lastTabKey, tab);
}

async loadLastTab(): Promise<number> {
  await this.ensureReady();
  const saved = await this._storage?.get(this.lastTabKey);
  return saved !== null && saved !== undefined ? saved : 0; // default = tab 0
}



}
