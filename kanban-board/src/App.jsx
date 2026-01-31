import { useState, useEffect } from 'react'
import './App.css'

// Dummy agents for now - real agents later
const initialAgents = [
  { id: 'agent-1', name: 'Milo', avatar: '🦞', status: 'idle', currentTask: null, color: '#00d9ff', role: 'General Assistant', deskItem: '☕️', hobby: 'reads docs' },
  { id: 'agent-2', name: 'Clawd', avatar: '🤖', status: 'idle', currentTask: null, color: '#00ff88', role: 'Coding Agent', deskItem: '🔧', hobby: 'debugs' },
  { id: 'agent-3', name: 'Agent 3', avatar: '👾', status: 'idle', currentTask: null, color: '#ff6464', role: 'Data Analyst', deskItem: '📈', hobby: 'analyzes' },
]

const initialTasks = {
  'task-1': { id: 'task-1', content: 'Set up GitHub OAuth', agentId: 'agent-1' },
  'task-2': { id: 'task-2', content: 'Build Kanban board', agentId: 'agent-1' },
  'task-3': { id: 'task-3', content: 'Create dashboard UI', agentId: 'agent-2' },
  'task-4': { id: 'task-4', content: 'Analyze data pipeline', agentId: 'agent-3' },
  'task-5': { id: 'task-5', content: 'Test API integration', agentId: 'agent-2' },
}

function App() {
  const [view, setView] = useState('smart') // 'smart', 'cozy', 'kanban'
  const [agents, setAgents] = useState(initialAgents)
  const [tasks, setTasks] = useState(initialTasks)
  const [newTask, setNewTask] = useState('')
  const [selectedAgent, setSelectedAgent] = useState('agent-1')
  const [editingTask, setEditingTask] = useState(null)
  const [editContent, setEditContent] = useState('')
  const [draggingTask, setDraggingTask] = useState(null)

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

    if (!taskId || fromAgentId === toAgentId) return

    setTasks(prev => ({
      ...prev,
      [taskId]: { ...prev[taskId], agentId: toAgentId }
    }))
    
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
              <div className="agent-avatar" style={{ animation: statusConfig.pulse ? 'bounce 1s infinite' : 'none' }}>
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
                  animation: agent.status === 'working' ? 'bounce 1s infinite' : 'none'
                }}>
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
                    onDragStart={(e) => handleDragStart(e, task.id, task.agentId)}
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
                ))}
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

  const renderCozyView = () => (
    <div className="cozy-office">
      <div className="office-room">
        <div className="room-decoration left">
          <div className="plant">🪴</div>
          <div className="bookshelf">📚</div>
          <div className="clock">🕐</div>
        </div>
        
        <div className="desks-row">
          {agents.map(agent => {
            const agentTasks = getAgentTasks(agent.id)
            const isWorking = agent.status === 'working'
            
            return (
              <div 
                key={agent.id} 
                className={`cozy-desk ${isWorking ? 'working' : ''}`}
                style={{ '--desk-color': agent.color }}
              >
                <div className="desk-top"></div>
                <div className="desk-body">
                  {/* Monitor */}
                  <div className="monitor">
                    <div className="screen">
                      {isWorking ? (
                        <div className="code-scroll">
                          <span>{'>'}</span>
                          <span className="typing" style={{ '--delay': '0s' }}>{'>'}</span>
                          <span className="typing" style={{ '--delay': '0.2s' }}>{'>'}</span>
                        </div>
                      ) : (
                        <div className="screen-idle">
                          {agent.hobby}
                        </div>
                      )}
                    </div>
                    <div className="monitor-stand"></div>
                  </div>
                  
                  {/* Agent */}
                  <div className={`agent-figure ${isWorking ? 'typing' : 'idle'}`}>
                    <div className="agent-head">{agent.avatar}</div>
                    <div className="agent-body"></div>
                  </div>
                  
                  {/* Desk items */}
                  <div className="desk-items">
                    <div className="item item-1">{agent.deskItem}</div>
                    <div className="item item-2">📝</div>
                  </div>
                </div>
                
                {/* Name tag */}
                <div className="name-tag" style={{ backgroundColor: agent.color }}>
                  {agent.name}
                </div>
                
                {/* Task indicator */}
                {agent.currentTask && (
                  <div className="task-bubble" style={{ backgroundColor: agent.color }}>
                    {agent.currentTask.content}
                  </div>
                )}
              </div>
            )
          })}
        </div>
        
        <div className="room-decoration right">
          <div className="window">🌆</div>
          <div className="couch">🛋️</div>
          <div className="lamp">💡</div>
        </div>
      </div>
      
      {/* Office stats */}
      <div className="office-stats">
        <div className="stat-bubble">
          <span className="stat-icon">📋</span>
          <span className="stat-value">{Object.keys(tasks).length}</span>
          <span className="stat-label">Total Tasks</span>
        </div>
        <div className="stat-bubble working">
          <span className="stat-icon">💻</span>
          <span className="stat-value">{agents.filter(a => a.status === 'working').length}</span>
          <span className="stat-label">Working</span>
        </div>
        <div className="stat-bubble idle">
          <span className="stat-icon">💤</span>
          <span className="stat-value">{agents.filter(a => a.status === 'idle').length}</span>
          <span className="stat-label">Idle</span>
        </div>
      </div>
    </div>
  )

  const renderKanbanView = () => (
    <>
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
                <span className="column-avatar">{agent.avatar}</span>
                <h2>{agent.name}</h2>
              </div>
              
              <div className="task-list">
                {agentTasks.map(task => (
                  <div
                    key={task.id}
                    className={`task ${draggingTask === task.id ? 'dragging' : ''}`}
                    draggable
                    onDragStart={(e) => handleDragStart(e, task.id, task.agentId)}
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
                ))}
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

  return (
    <div className="app">
      <h1>🎯 Multi-Agent Task Manager</h1>
      
      {/* View Switcher */}
      <div className="view-switcher">
        <button 
          className={`view-btn ${view === 'smart' ? 'active' : ''}`}
          onClick={() => setView('smart')}
        >
          🖥️ Smart Desk
        </button>
        <button 
          className={`view-btn ${view === 'cozy' ? 'active' : ''}`}
          onClick={() => setView('cozy')}
        >
          🏢 Cozy Office
        </button>
        <button 
          className={`view-btn ${view === 'kanban' ? 'active' : ''}`}
          onClick={() => setView('kanban')}
        >
          📋 Kanban
        </button>
      </div>

      {/* Render selected view */}
      {view === 'smart' && renderSmartView()}
      {view === 'cozy' && renderCozyView()}
      {view === 'kanban' && renderKanbanView()}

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
