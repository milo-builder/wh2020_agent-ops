import { useState, useEffect } from 'react'
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd'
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
  const [draggingId, setDraggingId] = useState(null)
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

  const onDragStart = (start) => {
    setDraggingId(start.draggableId)
    setEditingTask(null)
  }

  const onDragEnd = (result) => {
    setDraggingId(null)
    const { destination, source, draggableId } = result

    if (!destination) return

    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return
    }

    const start = data.columns[source.droppableId]
    const finish = data.columns[destination.droppableId]

    if (start === finish) {
      const newTaskIds = Array.from(start.taskIds)
      newTaskIds.splice(source.index, 1)
      newTaskIds.splice(destination.index, 0, draggableId)

      const newColumn = {
        ...start,
        taskIds: newTaskIds,
      }

      setData({
        ...data,
        columns: {
          ...data.columns,
          [newColumn.id]: newColumn,
        },
      })
      return
    }

    const startTaskIds = Array.from(start.taskIds)
    startTaskIds.splice(source.index, 1)
    const newStart = {
      ...start,
      taskIds: startTaskIds,
    }

    const finishTaskIds = Array.from(finish.taskIds)
    finishTaskIds.splice(destination.index, 0, draggableId)
    const newFinish = {
      ...finish,
      taskIds: finishTaskIds,
    }

    setData({
      ...data,
      columns: {
        ...data.columns,
        [newStart.id]: newStart,
        [newFinish.id]: newFinish,
      },
    })
  }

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

    const newData = {
      ...data,
      columns: {
        ...data.columns,
        [columnId]: {
          ...column,
          taskIds: newTaskIds,
        },
      },
    }

    setData(newData)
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

      <DragDropContext onDragStart={onDragStart} onDragEnd={onDragEnd}>
        <div className="board">
          {data.columnOrder.map((columnId) => {
            const column = data.columns[columnId]
            const tasks = column.taskIds.map((taskId) => data.tasks[taskId])

            return (
              <div key={column.id} className="column">
                <h2>{column.title}</h2>
                <Droppable droppableId={column.id}>
                  {(provided) => (
                    <div
                      className="task-list"
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                    >
                      {tasks.map((task, index) => (
                        <Draggable
                          key={task.id}
                          draggableId={task.id}
                          index={index}
                        >
                          {(provided) => (
                            <div
                              className={`task ${draggingId === task.id ? 'dragging' : ''}`}
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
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
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            )
          })}
        </div>
      </DragDropContext>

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
