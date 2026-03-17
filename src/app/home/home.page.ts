import { Component, OnInit, QueryList, ViewChildren, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonList,
  IonItem,
  IonItemSliding,
  IonCheckbox,
  IonInput,
  IonLabel,
  IonButton,
  IonItemOptions,
  IonItemOption,
  IonFab,
  IonFabButton,
  IonIcon,
  IonButtons
} from '@ionic/angular/standalone';
import { TodoService } from '../services/todo.service';
import { Todo } from '../services/todo';
import { ColorSketchModule } from 'ngx-color/sketch';

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  standalone: true,
  imports: [
    ColorSketchModule,
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonList,
    IonItem,
    IonItemSliding,
    IonCheckbox,
    IonInput,
    IonLabel,
    IonButton,
    IonItemOptions,
    IonItemOption,
    IonFab,
    IonFabButton,
    IonIcon,
    IonButtons
  ]
})
export class TodoPage implements OnInit {

  

  // Input for new todos
  newTodo: string = '';

  // Current todo list
  todos: Todo[] = [];

  // Unified undo stack
  undoStack: { 
    type: 'add' | 'delete' | 'toggleFinished' | 'toggleImportant' | 'edit' | 'checkAll'; 
    todo?: Todo;                 // for add/delete actions
    todoId?: number;             // for toggle/edits
    previousValue?: any;         // previous finished/important/text value
    previousStates?: { id: number; finished: boolean }[]; // for checkAll
  }[] = [];

  @ViewChildren('todoItem', { read: ElementRef }) todoItems!: QueryList<ElementRef>;

  private swipeTriggered = new Set<number>();

  currentTab: number = 0; // default tab = all todos

  // Tabs configuration (editable)
tabs = [
  { id: 0, title: 'All', color: 'linear-gradient(to left, #cf3cdc, #6a367f)'},
  { id: 1, title: '1', color: 'linear-gradient(to left, #43cec2, #237885)'},
  { id: 2, title: '2', color: 'linear-gradient(to left, #f49dab, #a44e5b)'},
  { id: 3, title: '3', color: 'linear-gradient(to left, #e86a3d, #ad3919)'},
  { id: 4, title: '4', color: 'linear-gradient(to left, #dbd372, #6a367f)'},
  { id: 5, title: '5', color: 'linear-gradient(to left, #43cec2, #7f4a1c)'},
  { id: 6, title: '6', color: 'linear-gradient(to left, #f49dab, #a44e5b)'},
  { id: 7, title: '7', color: 'linear-gradient(to left, #e86a3d, #ad3919)'}
];


editGradient(tab: any) {
  const newGradient = prompt(
    'Enter new CSS gradient:',
    tab.color
  );

  if (newGradient && newGradient.trim() !== '') {
    tab.color = newGradient.trim();
    this.todoService.saveTabTitles(this.tabs);
  }
}

showBgEditor = false;

toggleBgEditor() {
  this.showBgEditor = !this.showBgEditor;
}

changeGradient() {
  const newGradient = prompt(
    'Enter CSS gradient (example: linear-gradient(to right, #ff7e5f, #feb47b))',
    this.currentTabConfig.color
  );

  if (newGradient && newGradient.trim() !== '') {
    this.currentTabConfig.color = newGradient.trim();
    this.todoService.saveTabTitles(this.tabs);
  }
}



  get currentTabConfig() {
    return this.tabs.find(t => t.id === this.currentTab)!;
  }

  constructor(private todoService: TodoService) {}


async ngOnInit() {
  // Load saved tab titles
  const savedTabs = await this.todoService.loadTabTitles();
if (savedTabs.length) {
  savedTabs.forEach(saved => {
    const existing = this.tabs.find(t => t.id === saved.id);
    if (existing) {
      existing.title = saved.title;
      existing.color = saved.color;
    }
  });
  
}



  // Load last opened tab
  this.currentTab = await this.todoService.loadLastTab();

  // Load todos for that tab
  this.todos = await this.todoService.loadTodosByList(this.currentTab);

  this.updateCompleteAllState();
}


  // Editable tab title
  editTabTitle(tab: any) {
    const newTitle = prompt('Enter new tab title:', tab.title);
    if (newTitle !== null && newTitle.trim() !== '') {
      tab.title = newTitle.trim();
      this.todoService.saveTabTitles(this.tabs);
    }
  }

  // Switch tabs
async switchTab(tabIndex: number) {
  this.currentTab = tabIndex;

  // Play tab switch sound
  this.playSound('tab.mp3', tabIndex);

  // Load todos
  this.todos = await this.todoService.loadTodosByList(tabIndex);
  this.updateCompleteAllState();

  // Save last opened tab
  await this.todoService.saveLastTab(tabIndex);
}


playSound(soundFile: string, tabIndex: number) {
  const audio = new Audio(`assets/sounds/${soundFile}`);

  // 🔊 Increase volume (max is 1.0)
  audio.volume = 1.0; // change to 1.0 for max loudness

  // 🎵 Slight pitch difference per tab
  const rate = 1 + tabIndex * 0.00; // tab0=1, tab1=1.05, tab2=1.10, etc.
  audio.playbackRate = rate;

  audio.play().catch(e => console.log('Audio play failed', e));
}

  // Add a new todo
 async addTodo() {
  if (!this.newTodo.trim()) return;

  const addedTodo = await this.todoService.addTodo(this.newTodo.trim(), this.currentTab);

  // Undo stack
  this.undoStack.push({ type: 'add', todo: addedTodo });

  // Play sound
  this.playSound('add.mp3', this.currentTab);

  this.newTodo = '';
  this.todos = await this.todoService.loadTodosByList(this.currentTab);
  this.updateCompleteAllState();
}

  // Toggle a todo finished
 async toggleTodo(todo: Todo) {
  const previous = todo.finished;
  await this.todoService.toggleFinished(todo.id);

  this.undoStack.push({
    type: 'toggleFinished',
    todoId: todo.id,
    previousValue: previous
  });

  // Play checkbox sound
  this.playSound('check.mp3', this.currentTab);

  this.todos = await this.todoService.loadTodosByList(this.currentTab);
  this.updateCompleteAllState();
}

  // Toggle a todo important
async toggleImportant(todo: Todo) {
  const previous = todo.important;
  await this.todoService.toggleImportant(todo.id);

  this.undoStack.push({
    type: 'toggleImportant',
    todoId: todo.id,
    previousValue: previous
  });

  // Play important sound
  this.playSound('important.mp3', this.currentTab);

  this.todos = await this.todoService.loadTodosByList(this.currentTab);
}

  // Start editing
  editTodo(todo: Todo) {
    todo.editing = true;
  }

  // Finish editing
  async finishEdit(todo: Todo) {
    const previousText = todo.text;
    todo.editing = false;
    await this.todoService.updateTodoText(todo.id, todo.text);

    this.undoStack.push({
      type: 'edit',
      todoId: todo.id,
      previousValue: previousText
    });

    this.todos = await this.todoService.loadTodosByList(this.currentTab);
  }

  // Remove a todo
async removeTodo(todo: Todo) {
  await this.todoService.removeTodo(todo.id);

  this.undoStack.push({ type: 'delete', todo: { ...todo } });

  // Play delete sound
  this.playSound('delete.mp3', this.currentTab);

  this.todos = await this.todoService.loadTodosByList(this.currentTab);
  this.updateCompleteAllState();
}

  // Undo system
  undoSymbol: string = '';
  showUndoSymbol: boolean = false;

  async undoLastAction() {
    if (!this.undoStack.length) return;

    const lastAction = this.undoStack.pop()!;

    switch(lastAction.type) {
      case 'add':
        if (lastAction.todo) await this.todoService.removeTodo(lastAction.todo.id);
        break;

      case 'delete':
        if (lastAction.todo) await this.todoService.addTodoObject(lastAction.todo);
        break;

      case 'toggleFinished':
        if (lastAction.todoId !== undefined && lastAction.previousValue !== undefined) {
          const todo = this.todos.find(t => t.id === lastAction.todoId);
          if (todo && todo.finished !== lastAction.previousValue) {
            await this.todoService.toggleFinished(todo.id);
          }
        }
        break;

      case 'toggleImportant':
        if (lastAction.todoId !== undefined && lastAction.previousValue !== undefined) {
          const todo = this.todos.find(t => t.id === lastAction.todoId);
          if (todo && todo.important !== lastAction.previousValue) {
            await this.todoService.toggleImportant(todo.id);
          }
        }
        break;

      case 'edit':
        if (lastAction.todoId !== undefined && lastAction.previousValue !== undefined) {
          await this.todoService.updateTodoText(lastAction.todoId, lastAction.previousValue);
        }
        break;

      case 'checkAll':
        if (lastAction.previousStates) {
          for (let state of lastAction.previousStates) {
            const todo = this.todos.find(t => t.id === state.id);
            if (todo && todo.finished !== state.finished) {
              await this.todoService.toggleFinished(todo.id);
            }
          }
        }
        break;

    }

  this.playSound('undo.mp3', this.currentTab);

  this.todos = await this.todoService.loadTodosByList(this.currentTab);
  this.updateCompleteAllState();

    // Show undo feedback
    this.undoSymbol = '↜';
    this.showUndoSymbol = true;
    setTimeout(() => this.showUndoSymbol = false, 800);
  }

  /** Swiping logic */
  async onSwipe(event: any, todo: Todo, slidingItem: IonItemSliding) {
    if (event.detail.side === 'start') {
      await this.toggleImportant(todo);
    } else if (event.detail.side === 'end') {
      await this.removeTodo(todo);
    }
    slidingItem.close();
  }

  async onDrag(event: any, todo: Todo, slidingItem: IonItemSliding) {
    const deltaX = event.detail?.deltaX || 0;
    const threshold = 60;

    if (this.swipeTriggered.has(todo.id)) return;

    if (deltaX > threshold) {
      this.swipeTriggered.add(todo.id);
      await this.toggleImportant(todo);
      slidingItem.close();
    } else if (deltaX < -threshold) {
      this.swipeTriggered.add(todo.id);
      await this.removeTodo(todo);
      slidingItem.close();
    }
  }

  onSlideDidClose(todo: Todo) {
    this.swipeTriggered.delete(todo.id);
  }

  /** Smooth DOM animation when reloading todos */
  private async reloadTodos() {
    const oldPositions = this.todoItems.map(el => el.nativeElement.getBoundingClientRect().top);
    this.todos = [...await this.todoService.loadTodos()];
    await new Promise(r => setTimeout(r, 0));

    const newPositions = this.todoItems.map(el => el.nativeElement.getBoundingClientRect().top);

    this.todoItems.forEach((elRef, i) => {
      const delta = oldPositions[i] - newPositions[i];
      if (delta) {
        const el = elRef.nativeElement;
        el.style.transform = `translateY(${delta}px)`;
        requestAnimationFrame(() => {
          el.style.transition = 'transform 300ms ease, opacity 300ms ease';
          el.style.transform = '';
          el.addEventListener('transitionend', () => el.style.transition = '', { once: true });
        });
      }
    });
  }

  /** Complete all */
  completeAllActive: boolean = false;

  async toggleCompleteAll() {
    let targetTodos: Todo[] = [];

    if (this.currentTab === 0) targetTodos = await this.todoService.loadTodos();
    else targetTodos = this.todos;

    if (!targetTodos.length) return;

    const allFinished = targetTodos.every(t => t.finished);
    const newState = !allFinished;

    this.undoStack.push({
      type: 'checkAll',
      previousStates: targetTodos.map(t => ({ id: t.id, finished: t.finished }))
    });

    for (let todo of targetTodos) {
      if (todo.finished !== newState) {
        await this.todoService.toggleFinished(todo.id);
      }
    }

    this.todos = await this.todoService.loadTodosByList(this.currentTab);
    this.updateCompleteAllState();
  }

  private updateCompleteAllState() {
    this.completeAllActive = this.todos.length > 0 && this.todos.every(todo => todo.finished);
  }

  // Help overlay toggle
showHelpOverlay: boolean = false;

toggleHelpOverlay() {
  this.showHelpOverlay = !this.showHelpOverlay;
}

gradientStart: string = '#cf3cdc';
gradientEnd: string = '#6a367f';

applyGradient() {
  this.currentTabConfig.color = `linear-gradient(to right, ${this.gradientStart}, ${this.gradientEnd})`;
  this.todoService.saveTabTitles(this.tabs);
}



}
