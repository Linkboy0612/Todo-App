// 全局变量
let todos = [];
let currentFilter = 'all';

// LocalStorage 存储键名
const STORAGE_KEY = 'todoApp_todos';
const FILTER_KEY = 'todoApp_filter';

// 预加载过滤器状态（在DOM加载前执行）
(function preloadFilterState() {
    try {
        const savedFilter = localStorage.getItem(FILTER_KEY);
        if (savedFilter) {
            currentFilter = savedFilter;
        }
    } catch (error) {
        console.error('预加载过滤器状态失败:', error);
    }
})();

// DOM 元素获取
let todoInput, addBtn, todoItems, emptyState, taskCount, filterBtns, clearCompletedBtn, clearAllBtn, container;

// 应用就绪函数
function setAppReady() {
    if (container) {
        container.classList.remove('loading');
    }
}

// LocalStorage 操作函数
function saveTodosToStorage() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    } catch (error) {
        console.error('保存数据到LocalStorage失败:', error);
    }
}

function loadTodosFromStorage() {
    try {
        const savedTodos = localStorage.getItem(STORAGE_KEY);
        if (savedTodos) {
            todos = JSON.parse(savedTodos);
            // 确保每个todo对象都有完整的属性
            todos = todos.map(todo => ({
                id: todo.id || Date.now(),
                text: todo.text || '',
                completed: todo.completed || false,
                createdAt: todo.createdAt ? new Date(todo.createdAt) : new Date()
            }));
        }
    } catch (error) {
        console.error('从LocalStorage加载数据失败:', error);
        todos = []; // 如果加载失败，使用空数组
    }
}

function saveFilterToStorage() {
    try {
        localStorage.setItem(FILTER_KEY, currentFilter);
    } catch (error) {
        console.error('保存过滤器状态失败:', error);
    }
}

function loadFilterFromStorage() {
    try {
        const savedFilter = localStorage.getItem(FILTER_KEY);
        if (savedFilter) {
            currentFilter = savedFilter;
        }
    } catch (error) {
        console.error('加载过滤器状态失败:', error);
    }
}

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    // 获取DOM元素
    todoInput = document.getElementById('todo-input');
    addBtn = document.getElementById('add-btn');
    todoItems = document.getElementById('todo-items');
    emptyState = document.getElementById('empty-state');
    taskCount = document.querySelector('.task-count');
    filterBtns = document.querySelectorAll('.filter-btn');
    clearCompletedBtn = document.getElementById('clear-completed');
    clearAllBtn = document.getElementById('clear-all');
    container = document.querySelector('.container');
    
    // 从LocalStorage加载数据
    loadTodosFromStorage();
    // 注意：过滤器状态已经在预加载阶段设置了
    
    // 绑定添加按钮点击事件
    addBtn.addEventListener('click', addTodo);
    
    // 绑定输入框回车事件
    todoInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            addTodo();
        }
    });
    
    // 为任务列表添加事件委托
    todoItems.addEventListener('click', handleTodoClick);
    todoItems.addEventListener('change', handleTodoChange);
    
    // 绑定过滤器按钮事件
    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const filter = e.target.dataset.filter;
            setFilter(filter);
        });
    });
    
    // 绑定批量操作按钮事件
    if (clearCompletedBtn) {
        clearCompletedBtn.addEventListener('click', clearCompleted);
    }
    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', clearAll);
    }
    
    // 静默设置初始过滤器状态（不触发保存和渲染）
    setFilterSilent(currentFilter);
    
    // 初始渲染
    renderTodos();
    
    // 延迟一小段时间后移除加载状态，确保渲染完成
    setTimeout(() => {
        setAppReady();
    }, 50);
});

// 添加待办事项功能
function addTodo() {
    const todoText = todoInput.value.trim();
    
    // 检查输入是否为空
    if (todoText === '') {
        alert('请输入任务内容！');
        return;
    }
    
    // 创建新的待办事项对象
    const newTodo = {
        id: Date.now(), // 使用时间戳作为唯一ID
        text: todoText,
        completed: false,
        createdAt: new Date()
    };
    
    // 添加到待办事项数组
    todos.push(newTodo);
    
    // 保存到LocalStorage
    saveTodosToStorage();
    
    // 清空输入框
    todoInput.value = '';
    
    // 重新渲染列表
    renderTodos();
    
    // 让输入框重新获得焦点
    todoInput.focus();
}

// 渲染待办事项列表
function renderTodos() {
    // 更新任务计数
    updateTaskCount();
    
    // 根据当前过滤器获取要显示的任务
    const filteredTodos = getFilteredTodos();
    
    // 如果没有任务，显示空状态
    if (filteredTodos.length === 0) {
        emptyState.style.display = 'block';
        todoItems.style.display = 'none';
        return;
    }
    
    // 隐藏空状态，显示任务列表
    emptyState.style.display = 'none';
    todoItems.style.display = 'block';
    
    // 清空现有列表
    todoItems.innerHTML = '';
    
    // 渲染过滤后的待办事项
    filteredTodos.forEach(todo => {
        const li = createTodoElement(todo);
        todoItems.appendChild(li);
    });
}

// 创建单个待办事项元素
function createTodoElement(todo) {
    const li = document.createElement('li');
    li.className = `todo-item ${todo.completed ? 'completed' : ''}`;
    li.dataset.id = todo.id;
    
    li.innerHTML = `
        <input type="checkbox" class="todo-checkbox" ${todo.completed ? 'checked' : ''}>
        <span class="todo-text">${todo.text}</span>
        <div class="todo-actions">
            <button class="todo-action-btn complete" title="${todo.completed ? '标记为未完成' : '标记为完成'}">
                ${todo.completed ? '取消完成' : '完成'}
            </button>
            <button class="todo-action-btn delete" title="删除任务">删除</button>
        </div>
    `;
    
    return li;
}

// 处理任务列表点击事件（事件委托）
function handleTodoClick(e) {
    const target = e.target;
    const todoItem = target.closest('.todo-item');
    
    if (!todoItem) return;
    
    const todoId = parseInt(todoItem.dataset.id);
    
    // 处理完成按钮点击
    if (target.classList.contains('complete')) {
        toggleTodo(todoId);
    }
    // 处理删除按钮点击
    else if (target.classList.contains('delete')) {
        deleteTodo(todoId);
    }
}

// 处理复选框变化事件
function handleTodoChange(e) {
    const target = e.target;
    
    if (target.classList.contains('todo-checkbox')) {
        const todoItem = target.closest('.todo-item');
        const todoId = parseInt(todoItem.dataset.id);
        toggleTodo(todoId);
    }
}

// 切换任务完成状态
function toggleTodo(id) {
    const todo = todos.find(todo => todo.id === id);
    if (todo) {
        todo.completed = !todo.completed;
        // 保存到LocalStorage
        saveTodosToStorage();
        renderTodos();
    }
}

// 删除任务
function deleteTodo(id) {
    // 确认删除
    if (confirm('确定要删除这个任务吗？')) {
        todos = todos.filter(todo => todo.id !== id);
        // 保存到LocalStorage
        saveTodosToStorage();
        renderTodos();
    }
}

// 获取过滤后的任务列表
function getFilteredTodos() {
    switch (currentFilter) {
        case 'pending':
            return todos.filter(todo => !todo.completed);
        case 'completed':
            return todos.filter(todo => todo.completed);
        default:
            return todos;
    }
}

// 设置过滤器
function setFilter(filter) {
    currentFilter = filter;
    
    // 保存过滤器状态到LocalStorage
    saveFilterToStorage();
    
    // 更新过滤器按钮状态
    updateFilterButtons(filter);
    
    // 重新渲染列表
    renderTodos();
}

// 静默设置过滤器（不保存到LocalStorage，用于初始化）
function setFilterSilent(filter) {
    currentFilter = filter;
    
    // 更新过滤器按钮状态
    updateFilterButtons(filter);
}

// 更新过滤器按钮状态
function updateFilterButtons(filter) {
    if (filterBtns) {
        filterBtns.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.filter === filter) {
                btn.classList.add('active');
            }
        });
    }
}

// 清除已完成的任务
function clearCompleted() {
    const completedCount = todos.filter(todo => todo.completed).length;
    if (completedCount === 0) {
        alert('没有已完成的任务需要清除！');
        return;
    }
    
    if (confirm(`确定要清除 ${completedCount} 个已完成的任务吗？`)) {
        todos = todos.filter(todo => !todo.completed);
        // 保存到LocalStorage
        saveTodosToStorage();
        renderTodos();
    }
}

// 清空所有任务
function clearAll() {
    if (todos.length === 0) {
        alert('没有任务需要清除！');
        return;
    }
    
    if (confirm(`确定要清空所有 ${todos.length} 个任务吗？`)) {
        todos = [];
        // 保存到LocalStorage
        saveTodosToStorage();
        renderTodos();
    }
}

// 更新任务计数
function updateTaskCount() {
    const total = todos.length;
    const completed = todos.filter(todo => todo.completed).length;
    const pending = total - completed;
    
    taskCount.textContent = `共 ${total} 项任务`;
}
