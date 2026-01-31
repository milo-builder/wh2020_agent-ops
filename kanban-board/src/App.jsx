import React, { useState, useEffect, useRef } from 'react'
import './App.css'

// Dummy agents for now - real agents later
const initialAgents = [
  { id: 'agent-1', name: 'Milo', avatar: '🦞', status: 'idle', currentTask: null, color: '#00d9ff', role: 'General Assistant', deskItem: '☕️', hobby: 'reading docs' },
  { id: 'agent-2', name: 'Clawd', avatar: '🤖', status: 'idle', currentTask: null, color: '#00ff88', role: 'Coding Agent', deskItem: '🔧', hobby: 'debugging' },
  { id: 'agent-3', name: 'Nova', avatar: '👾', status: 'idle', currentTask: null, color: '#ff6464', role: 'Data Analyst', deskItem: '📊', hobby: 'crunching numbers' },
]

const initialTasks = {
  'task-1': { id: 'task-1', content: 'Set up GitHub OAuth', agentId: 'agent-1', completed: false },
  'task-2': { id: 'task-2', content: 'Build Kanban board', agentId: 'agent-1', completed: false },
  'task-3': { id: 'task-3', content: 'Create dashboard UI', agentId: 'agent-2', completed: false },
  'task-4': { id: 'task-4', content: 'Analyze data pipeline', agentId: 'agent-3', completed: false },
  'task-5': { id: 'task-5', content: 'Test API integration', agentId: 'agent-2', completed: false },
}

const initialNotes = [
  { id: 'note-1', content: 'Remember to set up OAuth before deployment', created: Date.now() },
  { id: 'note-2', content: 'Nova is great for data analysis tasks', created: Date.now() },
]

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarTab, setSidebarTab] = useState('all') // 'all', 'completed', 'agents', 'notes'
  const [view, setView] = useState('cozy') // 'smart' or 'cozy'
  const [agents, setAgents] = useState(initialAgents)
  const [tasks, setTasks] = useState(initialTasks)
  const [completedTasks, setCompletedTasks] = useState({})
  const [notes, setNotes] = useState(initialNotes)
  const [newTask, setNewTask] = useState('')
  const [selectedAgent, setSelectedAgent] = useState('agent-1')
  const [editingTask, setEditingTask] = useState(null)
  const [editContent, setEditContent] = useState('')
  const [draggingTask, setDraggingTask] = useState(null)
  const [newNote, setNewNote] = useState('')
  const [walkingAgent, setWalkingAgent] = useState(null)
  const [stretchTimer, setStretchTimer] = useState(0)
  const dragItemRef = useRef(null)
  const dragOverItemRef = useRef(null)
  const sidebarRef = useRef(null)

  // Close sidebar when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (sidebarOpen && sidebarRef.current && !sidebarRef.current.contains(e.target)) {
        setSidebarOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [sidebarOpen])

  // Walking timer
  useEffect(() => {
    const interval = setInterval(() => {
      setStretchTimer(prev => {
        if (prev >= 15) {
          const idleAgents = agents.filter(a => a.status === 'idle')
          if (idleAgents.length > 0 && Math.random() > 0.7) {
            const randomAgent = idleAgents[Math.floor(Math.random() * idleAgents.length)]
            setWalkingAgent(randomAgent.id)
            setTimeout(() => setWalkingAgent(null), 3000)
          }
          return 0
        }
        return prev + 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [agents])

  useEffect(() => {
    const saved = localStorage.getItem('agent-kanban-data')
    if (saved) {
      const data = JSON.parse(saved)
      setTasks(data.tasks || initialTasks)
      setCompletedTasks(data.completedTasks || {})
    }
    const savedNotes = localStorage.getItem('agent-kanban-notes')
    if (savedNotes) {
      setNotes(JSON.parse(savedNotes))
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('agent-kanban-data', JSON.stringify({ tasks, completedTasks }))
    localStorage.setItem('agent-kanban-notes', JSON.stringify(notes))
  }, [tasks, completedTasks, notes])

  // Update agent status based on tasks
  useEffect(() => {
    setAgents(prevAgents => 
      prevAgents.map(agent => {
        const agentTasks = Object.values(tasks).filter(t => t.agentId === agent.id && !t.completed)
        const topTask = agentTasks[0] || null
        return {
          ...agent,
          status: topTask ? 'working' : 'idle',
          currentTask: topTask
        }
      })
    )
  }, [tasks])

  // Drag and drop for reordering - simplified approach
  const handleTaskDragStart = (e, taskId, agentId) => {
    setDraggingTask(taskId)
    e.dataTransfer.setData('taskId', taskId)
    e.dataTransfer.setData('fromAgentId', agentId)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleTaskDragOver = (e) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleTaskDrop = (e, targetTaskId, targetAgentId) => {
    e.preventDefault()
    const draggedTaskId = e.dataTransfer.getData('taskId')
    const fromAgentId = e.dataTransfer.getData('fromAgentId')
    
    if (!draggedTaskId || draggedTaskId === targetTaskId) {
      setDraggingTask(null)
      return
    }

    if (fromAgentId === targetAgentId) {
      // Reorder within same column
      const agentTasks = Object.values(tasks).filter(t => t.agentId === targetAgentId && !t.completed)
      const taskIds = agentTasks.map(t => t.id)
      const fromIndex = taskIds.indexOf(draggedTaskId)
      const toIndex = taskIds.indexOf(targetTaskId)
      
      if (fromIndex !== -1 && toIndex !== -1 && fromIndex !== toIndex) {
        const newOrder = [...taskIds]
        const [moved] = newOrder.splice(fromIndex, 1)
        newOrder.splice(toIndex, 0, moved)
        
        setTasks(prev => {
          const newTasks = { ...prev }
          newOrder.forEach((id, idx) => {
            newTasks[id] = { ...newTasks[id], agentId: targetAgentId }
          })
          return newTasks
        })
      }
    } else {
      // Move to different column
      setTasks(prev => ({
        ...prev,
        [draggedTaskId]: { ...prev[draggedTaskId], agentId: targetAgentId }
      }))
    }
    setDraggingTask(null)
  }

  const handleColumnDrop = (e, toAgentId) => {
    e.preventDefault()
    const draggedTaskId = e.dataTransfer.getData('taskId')
    const fromAgentId = e.dataTransfer.getData('fromAgentId')
    
    if (draggedTaskId && fromAgentId !== toAgentId) {
      setTasks(prev => ({
        ...prev,
        [draggedTaskId]: { ...prev[draggedTaskId], agentId: toAgentId }
      }))
    }
    setDraggingTask(null)
  }

  const handleDragEnd = () => {
    setDraggingTask(null)
  }

  const addTask = () => {
    if (!newTask.trim()) return
    const newTaskId = `task-${Date.now()}`
    setTasks(prev => ({
      ...prev,
      [newTaskId]: { id: newTaskId, content: newTask, agentId: selectedAgent, completed: false }
    }))
    setNewTask('')
  }

  const toggleComplete = (taskId) => {
    const task = tasks[taskId]
    if (task.completed) {
      // Uncomplete
      setTasks(prev => ({
        ...prev,
        [taskId]: { ...prev[taskId], completed: false }
      }))
      const newCompleted = { ...completedTasks }
      delete newCompleted[taskId]
      setCompletedTasks(newCompleted)
    } else {
      // Complete
      setTasks(prev => ({
        ...prev,
        [taskId]: { ...prev[taskId], completed: true }
      }))
      setCompletedTasks(prev => ({
        ...prev,
        [taskId]: { ...task, completedAt: Date.now() }
      }))
    }
  }

  const deleteTask = (taskId) => {
    const newTasks = { ...tasks }
    delete newTasks[taskId]
    setTasks(newTasks)
    const newCompleted = { ...completedTasks }
    delete newCompleted[taskId]
    setCompletedTasks(newCompleted)
  }

  const startEdit = (task) => {
    setEditingTask(task.id)
    setEditContent(task.content)
  }

  const saveEdit = (taskId) => {
    if (!editContent.trim()) return
    setTasks(prev => ({
      ...prev,
      [taskId]: { ...prev[taskId], content: editContent }
    }))
    setEditingTask(null)
    setEditContent('')
  }

  const cancelEdit = () => {
    setEditingTask(null)
    setEditContent('')
  }

  const addNote = () => {
    if (!newNote.trim()) return
    const newNoteId = `note-${Date.now()}`
    setNotes(prev => [...prev, { id: newNoteId, content: newNote, created: Date.now() }])
    setNewNote('')
  }

  const deleteNote = (noteId) => {
    setNotes(prev => prev.filter(n => n.id !== noteId))
  }

  const getAgentTasks = (agentId) => {
    return Object.values(tasks).filter(t => t.agentId === agentId && !t.completed)
  }

  const renderSmartView = () => (
    <>
      <div className="agent-cards">
        {agents.map(agent => {
          const agentTasks = getAgentTasks(agent.id)
          return (
            <div 
              key={agent.id} 
              className={`agent-card ${agent.status === 'working' ? 'pulse' : ''}`}
              style={{ borderColor: agent.color }}
            >
              <div className="agent-avatar" style={{ animation: agent.status === 'working' ? 'bounce 0.8s infinite' : 'none' }}>
                {agent.avatar}
              </div>
              <div className="agent-info">
                <h3>{agent.name}</h3>
                <p>{agent.role}</p>
                <span className="agent-status" style={{ color: agent.color }}>
                  {agent.status === 'working' ? '💻 Working on:' : '💤 Idle'}
                </span>
                {agent.currentTask && (
                  <div className="current-task">"{agent.currentTask.content}"</div>
                )}
              </div>
              <div className="agent-stats">{agentTasks.length}</div>
            </div>
          )
        })}
      </div>

      <div className="add-task">
        <select 
          value={selectedAgent} 
          onChange={(e) => setSelectedAgent(e.target.value)}
          className="agent-select"
        >
          {agents.map(agent => (
            <option key={agent.id} value={agent.id}>{agent.avatar} {agent.name}</option>
          ))}
        </select>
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
        {agents.map(agent => {
          const agentTasks = getAgentTasks(agent.id)
          return (
            <div 
              key={agent.id} 
              className="column"
              style={{ borderColor: agent.color }}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDropToColumn(e, agent.id)}
            >
              <div className="column-header" style={{ color: agent.color }}>
                <span className="column-avatar" style={{ animation: agent.status === 'working' ? 'bounce 0.8s infinite' : 'none' }}>
                  {agent.avatar}
                </span>
                <h2>{agent.name}</h2>
              </div>
              
              <div className="task-list">
                {agentTasks.map(task => (
                  <div
                    key={task.id}
                    className={`task ${draggingTask === task.id ? 'dragging' : ''}`}
                    draggable
                    onDragStart={(e) => handleTaskDragStart(e, task.id, task.agentId)}
                    onDragOver={handleTaskDragOver}
                    onDrop={(e) => handleTaskDrop(e, task.id, agent.id)}
                    onDragEnd={handleDragEnd}
                    style={{ borderLeft: `3px solid ${agent.color}` }}
                  >
                    <input 
                      type="checkbox" 
                      className="task-checkbox"
                      checked={task.completed}
                      onChange={() => toggleComplete(task.id)}
                    />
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
                        <span onClick={() => startEdit(task)} className={task.completed ? 'completed' : ''}>{task.content}</span>
                        <div className="task-actions">
                          <button className="edit-btn" onClick={() => startEdit(task)}>✎</button>
                          <button className="delete-btn" onClick={() => deleteTask(task.id)}>×</button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
                <div 
                  className="drop-zone"
                  onDragOver={handleTaskDragOver}
                  onDrop={(e) => handleColumnDrop(e, agent.id)}
                />
                {agentTasks.length === 0 && <div className="empty-column">No tasks</div>}
              </div>
            </div>
          )
        })}
      </div>
    </>
  )

  const renderCozyView = () => {
    const workingCount = agents.filter(a => a.status === 'working').length
    const idleCount = agents.filter(a => a.status === 'idle').length
    
    return (
      <div className="cozy-office">
        <div className="office-header">
          <h2>🏢 Our Workspace</h2>
          <p className="office-subtitle">{workingCount} working • {idleCount} idle</p>
        </div>

        <div className="office-scene">
          {walkingAgent && (
            <div className="walking-agent">
              <span className="walking-avatar">{agents.find(a => a.id === walkingAgent)?.avatar}</span>
              <span className="walking-to">→ taking a walk</span>
            </div>
          )}

          <div className="desks-row">
            {agents.map(agent => {
              const agentTasks = getAgentTasks(agent.id)
              const isWorking = agent.status === 'working'
              const isWalking = walkingAgent === agent.id
              
              return (
                <div 
                  key={agent.id} 
                  className={`cozy-desk ${isWorking ? 'working' : 'idle'} ${isWalking ? 'walking' : ''}`}
                  style={{ '--desk-color': agent.color }}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDropToColumn(e, agent.id)}
                >
                  <div className="monitor">
                    <div className="screen">
                      {isWorking && agent.currentTask ? (
                        <div className="task-screen">
                          <div className="task-on-screen">{agent.currentTask.content}</div>
                          <div className="typing-cursor">|</div>
                        </div>
                      ) : (
                        <div className="idle-screen">
                          <div className="idle-icon">{agent.deskItem}</div>
                        </div>
                      )}
                    </div>
                    <div className="monitor-stand"></div>
                  </div>
                  
                  <div className={`agent-container ${isWorking ? 'typing' : 'relaxed'}`}>
                    <div className="agent-body-3d" style={{ '--agent-color': agent.color }}>
                      <div className="agent-head-3d">{agent.avatar}</div>
                      <div className="agent-torso"></div>
                    </div>
                    <div className="agent-arms">
                      <div className="arm left" style={{ animationDelay: isWorking ? '0s' : '2s' }}></div>
                      <div className="arm right" style={{ animationDelay: isWorking ? '0.3s' : '2.3s' }}></div>
                    </div>
                  </div>
                  
                  <div className="desk-3d">
                    <div className="desk-surface"></div>
                    <div className="desk-front"><div className="desk-drawer"></div></div>
                    <div className="desk-personal">
                      <div className="personal-item item-left" style={{ animation: isWorking ? 'itemPulse 1s infinite' : 'itemBounce 3s infinite' }}>
                        {agent.deskItem}
                      </div>
                    </div>
                  </div>

                  <div className="status-pill" style={{ backgroundColor: isWorking ? agent.color : '#555' }}>
                    {isWorking ? '💻 Working' : '💤 Idle'}
                  </div>
                </div>
              )
            })}
          </div>
          <div className="floor-mat"></div>
        </div>

        <div className="office-stats">
          <div className="stat-card"><span className="stat-number">{Object.keys(tasks).length}</span><span className="stat-label">Active Tasks</span></div>
          <div className="stat-card working"><span className="stat-number">{workingCount}</span><span className="stat-label">Working</span></div>
          <div className="stat-card idle"><span className="stat-number">{Object.keys(completedTasks).length}</span><span className="stat-label">Completed</span></div>
        </div>
      </div>
    )
  }

  const renderSidebarContent = () => {
    switch (sidebarTab) {
      case 'all':
        return (
          <div className="sidebar-section">
            <h3>📋 All Tasks</h3>
            <div className="task-list-full">
              {Object.values(tasks).map(task => {
                const agent = agents.find(a => a.id === task.agentId)
                return (
                  <div key={task.id} className="task-list-item">
                    <span className="task-agent" style={{ color: agent?.color }}>{agent?.avatar}</span>
                    <span className={task.completed ? 'completed' : ''}>{task.content}</span>
                    <input 
                      type="checkbox" 
                      checked={task.completed}
                      onChange={() => toggleComplete(task.id)}
                    />
                  </div>
                )
              })}
              {Object.keys(tasks).length === 0 && <p className="empty-message">No tasks yet</p>}
            </div>
          </div>
        )
      case 'completed':
        return (
          <div className="sidebar-section">
            <h3>✅ Completed Tasks</h3>
            <div className="task-list-full">
              {Object.entries(completedTasks).map(([id, task]) => {
                const agent = agents.find(a => a.id === task.agentId)
                return (
                  <div key={id} className="task-list-item completed">
                    <span className="task-agent" style={{ color: agent?.color }}>{agent?.avatar}</span>
                    <span>{task.content}</span>
                    <button className="delete-btn-small" onClick={() => deleteTask(id)}>×</button>
                  </div>
                )
              })}
              {Object.keys(completedTasks).length === 0 && <p className="empty-message">No completed tasks yet</p>}
            </div>
          </div>
        )
      case 'agents':
        return (
          <div className="sidebar-section">
            <h3>🤖 Agent Settings</h3>
            {agents.map(agent => (
              <div key={agent.id} className="agent-setting">
                <div className="agent-setting-header">
                  <span>{agent.avatar}</span>
                  <span>{agent.name}</span>
                  <span className="agent-role">{agent.role}</span>
                </div>
                <div className="agent-setting-body">
                  <label>Desk item: <select value={agent.deskItem} disabled><option>{agent.deskItem}</option></select></label>
                  <label>Status: <span className="status-badge" style={{ backgroundColor: agent.color }}>{agent.status}</span></label>
                </div>
              </div>
            ))}
          </div>
        )
      case 'notes':
        return (
          <div className="sidebar-section">
            <h3>📝 Notes</h3>
            <div className="notes-input">
              <input
                type="text"
                placeholder="Add a note..."
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && addNote()}
              />
              <button onClick={addNote}>+</button>
            </div>
            <div className="notes-list">
              {notes.map(note => (
                <div key={note.id} className="note-item">
                  <p>{note.content}</p>
                  <button className="delete-btn-small" onClick={() => deleteNote(note.id)}>×</button>
                </div>
              ))}
              {notes.length === 0 && <p className="empty-message">No notes yet</p>}
            </div>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="app">
      <h1>🎯 Agent Workspace</h1>
      
      <div className={`view-switcher ${sidebarOpen ? 'with-sidebar' : ''}`}>
        <button className={`view-btn ${view === 'smart' ? 'active' : ''}`} onClick={() => setView('smart')}>📋 Task Board</button>
        <button className={`view-btn ${view === 'cozy' ? 'active' : ''}`} onClick={() => setView('cozy')}>🏢 Office View</button>
        <button className="view-btn sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
          {sidebarOpen ? '◀' : '▶'} Menu
        </button>
      </div>

      {/* Sidebar */}
      <div className={`sidebar ${sidebarOpen ? 'open' : ''}`} ref={sidebarRef}>
        <div className="sidebar-tabs">
          <button className={sidebarTab === 'all' ? 'active' : ''} onClick={() => setSidebarTab('all')}>📋</button>
          <button className={sidebarTab === 'completed' ? 'active' : ''} onClick={() => setSidebarTab('completed')}>✅</button>
          <button className={sidebarTab === 'agents' ? 'active' : ''} onClick={() => setSidebarTab('agents')}>🤖</button>
          <button className={sidebarTab === 'notes' ? 'active' : ''} onClick={() => setSidebarTab('notes')}>📝</button>
        </div>
        <div className="sidebar-content">
          {renderSidebarContent()}
        </div>
      </div>

      {view === 'smart' && renderSmartView()}
      {view === 'cozy' && renderCozyView()}

      <div className="stats">
        <span>Active: {Object.keys(tasks).length}</span>
        {agents.map(agent => (
          <span key={agent.id} style={{ color: agent.color }}>{agent.avatar} {getAgentTasks(agent.id).length}</span>
        ))}
      </div>
    </div>
  )
}

export default App
