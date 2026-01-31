import { useState, useEffect } from 'react'
import './App.css'

// Dummy agents for now - real agents later
const initialAgents = [
  { id: 'agent-1', name: 'Milo', avatar: '🦞', status: 'idle', color: '#00d9ff', role: 'General Assistant' },
  { id: 'agent-2', name: 'Clawd', avatar: '🤖', status: 'idle', color: '#00ff88', role: 'Coding Agent' },
  { id: 'agent-3', name: 'Agent 3', avatar: '👾', status: 'idle', color: '#ff6464', role: 'Data Analyst' },
]

const initialTasks = {
  'task-1': { id: 'task-1', content: 'Set up GitHub OAuth', agentId: 'agent-1' },
  'task-2': { id: 'task-2', content: 'Build Kanban board', agentId: 'agent-1' },
  'task-3': { id: 'task-3', content: 'Create dashboard UI', agentId: 'agent-2' },
  'task-4': { id: 'task-4', content: 'Analyze data pipeline', agentId: 'agent-3' },
  'task-5': { id: 'task-5', content: 'Test API integration', agentId: 'agent-2' },
}

function App() {
  const [agents] = useState(initialAgents)
  const [tasks, setTasks] = useState(initialTasks)
  const [newTask, setNewTask] = useState('')
  const [selectedAgent, setSelectedAgent] = useState('agent-1')
  const [editingTask, setEditingTask] = useState(null)
  const [editContent, setEditContent] = useState('')

  useEffect(() => {
    const saved = localStorage.getItem('agent-kanban-data')
    if (saved) {
      const data = JSON.parse(saved)
      setTasks(data.tasks || initialTasks)
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('agent-kanban-data', JSON.stringify({ tasks }))
  }, [tasks])

  // Native drag and drop
  const handleDragStart = (e, taskId, fromAgentId) => {
    e.dataTransfer.setData('taskId', taskId)
    e.dataTransfer.setData('fromAgentId', fromAgentId)
    e.dataTransfer.effectAllowed = 'move'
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

    // Update agent status
    updateAgentStatus(toAgentId, 'working')
    setTimeout(() => updateAgentStatus(fromAgentId, 'idle'), 1000)
  }

  const updateAgentStatus = (agentId, status) => {
    // In real implementation, this would update agent state
    console.log(`Agent ${agentId} status: ${status}`)
  }

  const addTask = () => {
    if (!newTask.trim()) return

    const newTaskId = `task-${Date.now()}`
    const newTask = {
      id: newTaskId,
      content: newTask,
      agentId: selectedAgent,
    }

    setTasks(prev => ({
      ...prev,
      [newTaskId]: newTask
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

  const getStatusIcon = (status) => {
    switch (status) {
      case 'idle': return '💤'
      case 'working': return '💻'
      case 'thinking': return '🤔'
      case 'done': return '✅'
      default: return '💤'
    }
  }

  return (
    <div className="app">
      <h1>🎯 Multi-Agent Task Manager</h1>
      
      {/* Agent Cards */}
      <div className="agent-cards">
        {agents.map(agent => (
          <div 
            key={agent.id} 
            className="agent-card"
            style={{ borderColor: agent.color }}
          >
            <div className="agent-avatar">{agent.avatar}</div>
            <div className="agent-info">
              <h3>{agent.name}</h3>
              <p>{agent.role}</p>
              <span className="agent-status">
                {getStatusIcon(agent.status)} {agent.status}
              </span>
            </div>
            <div className="agent-stats">
              {getAgentTasks(agent.id).length} tasks
            </div>
          </div>
        ))}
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
                <span className="column-avatar">{agent.avatar}</span>
                <h2>{agent.name}</h2>
              </div>
              
              <div className="task-list">
                {agentTasks.map(task => (
                  <div
                    key={task.id}
                    className="task"
                    draggable
                    onDragStart={(e) => handleDragStart(e, task.id, task.agentId)}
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

      {/* Stats */}
      <div className="stats">
        <span>Total: {Object.keys(tasks).length} tasks</span>
        {agents.map(agent => (
          <span key={agent.id}>
            {agent.avatar} {getAgentTasks(agent.id).length}
          </span>
        ))}
      </div>
    </div>
  )
}

export default App
