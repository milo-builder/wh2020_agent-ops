import { useState, useEffect, useCallback } from 'react'
import './App.css'

const initialData = {
  tasks: {
    'task-1': { id: 'task-1', content: 'Set up GitHub OAuth' },
    'task-2': { id: 'task-2', content: 'Build Kanban board' },
    'task-3': { id: 'task-3', content: 'Create dashboard project' },
    'task-4': { id: 'task-4', content: 'Explore avatar animation' },
  },
  columns: {
    'column-1': {
      id: 'column-1',
      title: 'To Do',
      taskIds: ['task-1', 'task-2', 'task-3', 'task-4'],
    },
    'column-2': {
      id: 'column-2',
      title: 'In Progress',
      taskIds: [],
    },
    'column-3': {
      id: 'column-3',
      title: 'Done',
      taskIds: [],
    },
  },
  columnOrder: ['column-1', 'column-2', 'column-3'],
}

function App() {
  const [data, setData] = useState(initialData)
  const [newTask, setNewTask] = useState('')
  const [draggingTask, setDraggingTask] = useState(null)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const [editingTask, setEditingTask] = useState(null)
  const [editContent, setEditContent] = useState('')

  useEffect(() => {
    const saved = localStorage.getItem('kanban-data')
    if (saved) {
      setData(JSON.parse(saved))
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('kanban-data', JSON.stringify(data))
  }, [data])

  const handleDragStart = useCallback((e, task, columnId, index) => {
    e.dataTransfer.setData('taskId', task.id)
    e.dataTransfer.setData('fromColumn', columnId)
    e.dataTransfer.setData('fromIndex', index)
    e.dataTransfer.effectAllowed = 'move'
    
    // Create custom drag image centered on cursor
    const dragImage = document.createElement('div')
    dragImage.style.cssText = `
      position: absolute;
      top: -1000px;
      left: -1000px;
      padding: 15px 20px;
      background: rgba(255,255,255,0.15);
      border: 1px solid rgba(0,217,255,0.5);
      border-radius: 8px;
      color: #e0e0e0;
      font-family: inherit;
      font-size: 14px;
      box-shadow: 0 10px 30px rgba(0,217,255,0.3);
    `
    dragImage.textContent = task.content
    document.body.appendChild(dragImage)
    e.dataTransfer.setDragImage(dragImage, dragImage.offsetWidth / 2, dragImage.offsetHeight / 2)
    setTimeout(() => document.body.removeChild(dragImage), 0)
  }, [])

  const handleDragOver = useCallback((e) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }, [])

  const handleDrop = useCallback((e, toColumnId, toIndex) => {
    e.preventDefault()
    const taskId = e.dataTransfer.getData('taskId')
    const fromColumnId = e.dataTransfer.getData('fromColumn')
    const fromIndex = parseInt(e.dataTransfer.getData('fromIndex'))

    if (!taskId || fromColumnId === toColumnId && fromIndex === toIndex) return

    setData(prev => {
      const newData = { ...prev }
      const fromColumn = { ...newData.columns[fromColumnId] }
      const toColumn = { ...newData.columns[toColumnId] }
      
      const newFromTaskIds = [...fromColumn.taskIds]
      const newToTaskIds = fromColumnId === toColumnId ? newFromTaskIds : [...toColumn.taskIds]
      
      newFromTaskIds.splice(fromIndex, 1)
      
      if (fromColumnId === toColumnId) {
        newFromTaskIds.splice(toIndex, 0, taskId)
        newData.columns[fromColumnId] = { ...fromColumn, taskIds: newFromTaskIds }
      } else {
        newToTaskIds.splice(toIndex, 0, taskId)
        newData.columns[fromColumnId] = { ...fromColumn, taskIds: newFromTaskIds }
        newData.columns[toColumnId] = { ...toColumn, taskIds: newToTaskIds }
      }
      
      return newData
    })
  }, [])

  const addTask = () => {
    if (!newTask.trim()) return

    const newTaskId = `task-${Date.now()}`
    const newTaskObj = {
      id: newTaskId,
      content: newTask,
    }

    setData({
      ...data,
      tasks: {
        ...data.tasks,
        [newTaskId]: newTaskObj,
      },
      columns: {
        ...data.columns,
        'column-1': {
          ...data.columns['column-1'],
          taskIds: [newTaskId, ...data.columns['column-1'].taskIds],
        },
      },
    })
    setNewTask('')
  }

  const deleteTask = (taskId, columnId) => {
    const column = data.columns[columnId]
    const newTaskIds = column.taskIds.filter((id) => id !== taskId)

    setData({
      ...data,
      columns: {
        ...data.columns,
        [columnId]: {
          ...column,
          taskIds: newTaskIds,
        },
      },
    })
  }

  const startEdit = (task) => {
    setEditingTask(task.id)
    setEditContent(task.content)
  }

  const saveEdit = (taskId) => {
    if (!editContent.trim()) return

    setData({
      ...data,
      tasks: {
        ...data.tasks,
        [taskId]: {
          ...data.tasks[taskId],
          content: editContent,
        },
      },
    })
    setEditingTask(null)
    setEditContent('')
  }

  const cancelEdit = () => {
    setEditingTask(null)
    setEditContent('')
  }

  return (
    <div className="app">
      <h1>🎯 Project Kanban</h1>
      
      <div className="add-task">
        <input
          type="text"
          placeholder="Add new task..."
          value={newTask}
          onChange={(e) => setNewTask(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && addTask()}
        />
        <button onClick={addTask}>Add Task</button>
      </div>

      <div className="board">
        {data.columnOrder.map((columnId) => {
          const column = data.columns[columnId]
          const tasks = column.taskIds.map((taskId) => data.tasks[taskId])

          return (
            <div 
              key={column.id} 
              className="column"
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, columnId, tasks.length)}
            >
              <h2>{column.title}</h2>
              <div className="task-list">
                {tasks.map((task, index) => (
                  <div
                    key={task.id}
                    className="task"
                    draggable
                    onDragStart={(e) => handleDragStart(e, task, columnId, index)}
                  >
                    {editingTask === task.id ? (
                      <div className="edit-mode">
                        <input
                          type="text"
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && saveEdit(task.id)}
                          autoFocus
                        />
                        <button className="save-btn" onClick={() => saveEdit(task.id)}>✓</button>
                        <button className="cancel-btn" onClick={cancelEdit}>×</button>
                      </div>
                    ) : (
                      <>
                        <span onClick={() => startEdit(task)}>{task.content}</span>
                        <div className="task-actions">
                          <button className="edit-btn" onClick={() => startEdit(task)}>✎</button>
                          <button 
                            className="delete-btn"
                            onClick={() => deleteTask(task.id, column.id)}
                          >
                            ×
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      <div className="stats">
        <span>Total: {Object.keys(data.tasks).length} tasks</span>
        <span>To Do: {data.columns['column-1'].taskIds.length}</span>
        <span>In Progress: {data.columns['column-2'].taskIds.length}</span>
        <span>Done: {data.columns['column-3'].taskIds.length}</span>
      </div>
    </div>
  )
}

export default App
