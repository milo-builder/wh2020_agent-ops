import React, { useState, useEffect } from 'react'
import './App.css'

// Dummy agents for now - real agents later
const initialAgents = [
  { id: 'agent-1', name: 'Milo', avatar: '🦞', status: 'idle', currentTask: null, color: '#00d9ff', role: 'General Assistant', deskItem: '☕️', hobby: 'reading docs' },
  { id: 'agent-2', name: 'Clawd', avatar: '🤖', status: 'idle', currentTask: null, color: '#00ff88', role: 'Coding Agent', deskItem: '🔧', hobby: 'debugging' },
  { id: 'agent-3', name: 'Nova', avatar: '👾', status: 'idle', currentTask: null, color: '#ff6464', role: 'Data Analyst', deskItem: '📊', hobby: ' crunching numbers' },
]

const initialTasks = {
  'task-1': { id: 'task-1', content: 'Set up GitHub OAuth', agentId: 'agent-1' },
  'task-2': { id: 'task-2', content: 'Build Kanban board', agentId: 'agent-1' },
  'task-3': { id: 'task-3', content: 'Create dashboard UI', agentId: 'agent-2' },
  'task-4': { id: 'task-4', content: 'Analyze data pipeline', agentId: 'agent-3' },
  'task-5': { id: 'task-5', content: 'Test API integration', agentId: 'agent-2' },
}

function App() {
  const [view, setView] = useState('cozy') // 'smart' or 'cozy' only now
  const [agents, setAgents] = useState(initialAgents)
  const [tasks, setTasks] = useState(initialTasks)
  const [newTask, setNewTask] = useState('')
  const [selectedAgent, setSelectedAgent] = useState('agent-1')
  const [editingTask, setEditingTask] = useState(null)
  const [editContent, setEditContent] = useState('')
  const [draggingTask, setDraggingTask] = useState(null)
  const [walkingAgent, setWalkingAgent] = useState(null)
  const [stretchTimer, setStretchTimer] = useState(0)

  // Walking timer
  useEffect(() => {
    const interval = setInterval(() => {
      setStretchTimer(prev => {
        if (prev >= 15) { // Every 15 seconds
          // Random agent takes a walk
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
    }
    
    const savedView = localStorage.getItem('agent-kanban-view')
    if (savedView) {
      setView(savedView)
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('agent-kanban-data', JSON.stringify({ tasks }))
    localStorage.setItem('agent-kanban-view', view)
  }, [tasks, view])

  // Update agent status based on tasks
  useEffect(() => {
    setAgents(prevAgents => 
      prevAgents.map(agent => {
        const agentTasks = Object.values(tasks).filter(t => t.agentId === agent.id)
        const topTask = agentTasks[0] || null
        return {
          ...agent,
          status: topTask ? 'working' : 'idle',
          currentTask: topTask
        }
      })
    )
  }, [tasks])

  // Native drag and drop
  const handleDragStart = (e, taskId, fromAgentId) => {
    setDraggingTask(taskId)
    e.dataTransfer.setData('taskId', taskId)
    e.dataTransfer.setData('fromAgentId', fromAgentId)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragEnd = () => {
    setDraggingTask(null)
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleDrop = (e, toAgentId) => {
    e.preventDefault()
    const taskId = e.dataTransfer.getData('taskId')
    const fromAgentId = e.dataTransfer.getData('fromAgentId')
    const toIndex = parseInt(e.dataTransfer.getData('toIndex') || '0')

    if (!taskId) return

    if (fromAgentId === toAgentId) {
      // Reorder within the same column
      const agentTasks = Object.values(tasks).filter(t => t.agentId === fromAgentId)
      const taskIds = agentTasks.map(t => t.id)
      const fromIndex = taskIds.indexOf(taskId)
      
      if (fromIndex !== toIndex && fromIndex !== -1) {
        // Remove from old position
        taskIds.splice(fromIndex, 1)
        // Insert at new position
        taskIds.splice(toIndex, 0, taskId)
        
        // Update all tasks' agentIds to reflect new order
        setTasks(prev => {
          const newTasks = { ...prev }
          taskIds.forEach((id, index) => {
            newTasks[id] = { ...newTasks[id], agentId: toAgentId }
          })
          return newTasks
        })
      }
    } else {
      // Move to different column
      setTasks(prev => ({
        ...prev,
        [taskId]: { ...prev[taskId], agentId: toAgentId }
      }))
    }
    
    setDraggingTask(null)
  }

  const addTask = () => {
    if (!newTask.trim()) return

    const newTaskId = `task-${Date.now()}`
    const newTaskObj = {
      id: newTaskId,
      content: newTask,
      agentId: selectedAgent,
    }

    setTasks(prev => ({
      ...prev,
      [newTaskId]: newTaskObj
    }))
    setNewTask('')
  }

  const deleteTask = (taskId) => {
    const newTasks = { ...tasks }
    delete newTasks[taskId]
    setTasks(newTasks)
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

  const getAgentTasks = (agentId) => {
    return Object.values(tasks).filter(task => task.agentId === agentId)
  }

  const getStatusConfig = (status) => {
    switch (status) {
      case 'working':
        return { icon: '💻', text: 'Working on:', pulse: true }
      case 'thinking':
        return { icon: '🤔', text: 'Thinking about:', pulse: true }
      case 'idle':
        return { icon: '💤', text: 'Idle', pulse: false }
      default:
        return { icon: '💤', text: 'Idle', pulse: false }
    }
  }

  const renderSmartView = () => (
    <>
      {/* Agent Cards */}
      <div className="agent-cards">
        {agents.map(agent => {
          const statusConfig = getStatusConfig(agent.status)
          const agentTasks = getAgentTasks(agent.id)
          return (
            <div 
              key={agent.id} 
              className={`agent-card ${statusConfig.pulse ? 'pulse' : ''}`}
              style={{ borderColor: agent.color }}
            >
              <div className="agent-avatar" style={{ animation: statusConfig.pulse ? 'bounce 0.8s infinite' : 'none' }}>
                {agent.avatar}
              </div>
              <div className="agent-info">
                <h3>{agent.name}</h3>
                <p>{agent.role}</p>
                <span className="agent-status" style={{ color: agent.color }}>
                  {statusConfig.icon} {statusConfig.text}
                </span>
                {agent.currentTask && (
                  <div className="current-task">
                    "{agent.currentTask.content}"
                  </div>
                )}
              </div>
              <div className="agent-stats">
                {agentTasks.length}
              </div>
            </div>
          )
        })}
      </div>

      {/* Add Task */}
      <div className="add-task">
        <select 
          value={selectedAgent} 
          onChange={(e) => setSelectedAgent(e.target.value)}
          className="agent-select"
        >
          {agents.map(agent => (
            <option key={agent.id} value={agent.id}>
              {agent.avatar} {agent.name}
            </option>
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

      {/* Agent Columns */}
      <div className="board">
        {agents.map(agent => {
          const agentTasks = getAgentTasks(agent.id)
          return (
            <div 
              key={agent.id} 
              className="column"
              style={{ borderColor: agent.color }}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, agent.id)}
            >
              <div className="column-header" style={{ color: agent.color }}>
                <span className="column-avatar" style={{ 
                  animation: agent.status === 'working' ? 'bounce 0.8s infinite' : 'none'
                }}>
                  {agent.avatar}
                </span>
                <h2>{agent.name}</h2>
              </div>
              
              <div className="task-list">
                {agentTasks.map((task, index) => (
                  <React.Fragment key={task.id}>
                    {/* Drop zone above task */}
                    <div 
                      className="drop-zone"
                      onDragOver={(e) => {
                        e.preventDefault()
                        e.dataTransfer.setData('taskId', task.id)
                        e.dataTransfer.setData('fromAgentId', task.agentId)
                        e.dataTransfer.setData('toIndex', index)
                      }}
                      onDrop={(e) => handleDrop(e, agent.id)}
                    />
                    <div
                      className={`task ${draggingTask === task.id ? 'dragging' : ''}`}
                      draggable
                      onDragStart={(e) => {
                        handleDragStart(e, task.id, task.agentId)
                        e.dataTransfer.setData('toIndex', index)
                      }}
                      onDragEnd={handleDragEnd}
                      style={{ borderLeft: `3px solid ${agent.color}` }}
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
                              onClick={() => deleteTask(task.id)}
                            >
                              ×
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </React.Fragment>
                ))}
                {/* Drop zone at the end */}
                <div 
                  className="drop-zone"
                  onDragOver={(e) => {
                    e.preventDefault()
                    e.dataTransfer.setData('taskId', '')
                    e.dataTransfer.setData('fromAgentId', agent.id)
                    e.dataTransfer.setData('toIndex', agentTasks.length)
                  }}
                  onDrop={(e) => handleDrop(e, agent.id)}
                />
                {agentTasks.length === 0 && (
                  <div className="empty-column">
                    No tasks assigned
                  </div>
                )}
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
        {/* Office header */}
        <div className="office-header">
          <h2>🏢 Our Workspace</h2>
          <p className="office-subtitle">
            {workingCount} working • {idleCount} idle
          </p>
        </div>

        {/* Main office scene */}
        <div className="office-scene">
          {/* Walking agent area */}
          {walkingAgent && (
            <div className="walking-agent">
              <span className="walking-avatar">
                {agents.find(a => a.id === walkingAgent)?.avatar}
              </span>
              <span className="walking-to">→ to the printer</span>
            </div>
          )}

          {/* Walking path */}
          <div className="walking-path"></div>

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
                >
                  {/* Monitor with animation */}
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
                  
                  {/* Agent */}
                  <div className={`agent-container ${isWorking ? 'typing' : 'relaxed'}`}>
                    <div 
                      className="agent-body-3d"
                      style={{ '--agent-color': agent.color }}
                    >
                      <div className="agent-head-3d">{agent.avatar}</div>
                      <div className="agent-torso"></div>
                    </div>
                    {/* Arms */}
                    <div className="agent-arms">
                      <div className="arm left" style={{ animationDelay: isWorking ? '0s' : '2s' }}></div>
                      <div className="arm right" style={{ animationDelay: isWorking ? '0.3s' : '2.3s' }}></div>
                    </div>
                  </div>
                  
                  {/* Desk with items */}
                  <div className="desk-3d">
                    <div className="desk-surface"></div>
                    <div className="desk-front">
                      <div className="desk-drawer"></div>
                    </div>
                    {/* Personal items */}
                    <div className="desk-personal">
                      <div className="personal-item item-left" style={{ animation: isWorking ? 'itemPulse 1s infinite' : 'itemBounce 3s infinite' }}>
                        {agent.deskItem}
                      </div>
                    </div>
                  </div>

                  {/* Status pill */}
                  <div className="status-pill" style={{ backgroundColor: isWorking ? agent.color : '#555' }}>
                    {isWorking ? '💻 Working' : '💤 Idle'}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Office floor details */}
          <div className="floor-mat"></div>
        </div>

        {/* Office stats */}
        <div className="office-stats">
          <div className="stat-card">
            <span className="stat-number">{Object.keys(tasks).length}</span>
            <span className="stat-label">Total Tasks</span>
          </div>
          <div className="stat-card working">
            <span className="stat-number">{workingCount}</span>
            <span className="stat-label">Working</span>
          </div>
          <div className="stat-card idle">
            <span className="stat-number">{idleCount}</span>
            <span className="stat-label">Idle</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="app">
      <h1>🎯 Agent Workspace</h1>
      
      {/* View Switcher */}
      <div className="view-switcher">
        <button 
          className={`view-btn ${view === 'smart' ? 'active' : ''}`}
          onClick={() => setView('smart')}
        >
          📋 Task Board
        </button>
        <button 
          className={`view-btn ${view === 'cozy' ? 'active' : ''}`}
          onClick={() => setView('cozy')}
        >
          🏢 Office View
        </button>
      </div>

      {/* Render selected view */}
      {view === 'smart' && renderSmartView()}
      {view === 'cozy' && renderCozyView()}

      {/* Stats footer */}
      <div className="stats">
        <span>Total: {Object.keys(tasks).length} tasks</span>
        {agents.map(agent => (
          <span key={agent.id} style={{ color: agent.color }}>
            {agent.avatar} {getAgentTasks(agent.id).length}
          </span>
        ))}
      </div>
    </div>
  )
}

export default App
