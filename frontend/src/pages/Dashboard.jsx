import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import apiClient from '../api/client';
import { LogOut, Plus, Trash2, Edit3, CheckCircle2, Circle, Clock } from 'lucide-react';

export default function Dashboard() {
  const { user, logout, refreshToken } = useAuthStore();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const { data } = await apiClient.get('/tasks');
      setTasks(data.data || []);
    } catch (error) {
      console.error('Failed to fetch tasks', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    try {
      const { data } = await apiClient.post('/tasks', { 
        title: newTaskTitle,
        status: 'todo',
        priority: 'medium'
      });
      setTasks([data.data, ...tasks]);
      setNewTaskTitle('');
    } catch (error) {
      console.error('Failed to create task', error);
    }
  };

  const toggleTaskStatus = async (task) => {
    const newStatus = task.status === 'done' ? 'todo' : 'done';
    
    // Optimistic update
    setTasks(tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t));

    try {
      await apiClient.put(`/tasks/${task.id}`, { status: newStatus });
    } catch (error) {
      // Revert on failure
      setTasks(tasks.map(t => t.id === task.id ? { ...t, status: task.status } : t));
    }
  };

  const deleteTask = async (id) => {
    // Optimistic update
    const previousTasks = [...tasks];
    setTasks(tasks.filter(t => t.id !== id));

    try {
      await apiClient.delete(`/tasks/${id}`);
    } catch (error) {
       setTasks(previousTasks);
    }
  };

  const handleLogout = async () => {
    try {
      await apiClient.post('/auth/logout', { refreshToken });
    } catch (e) {
      console.error(e);
    } finally {
      logout();
    }
  };

  return (
    <div className="main-content">
      {/* Header */}
      <header className="glass-panel" style={{ padding: '1.5rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 className="text-gradient">Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Welcome back, {user?.name}</p>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {user?.role === 'admin' && (
            <span style={{ background: 'rgba(124, 58, 237, 0.2)', color: '#c4b5fd', padding: '0.25rem 0.75rem', borderRadius: 'var(--radius-full)', fontSize: '0.8rem', fontWeight: '500' }}>
              ADMIN
            </span>
          )}
          <button 
            onClick={handleLogout}
            style={{ 
              background: 'transparent', 
              border: '1px solid var(--glass-border)', 
              color: 'var(--text-primary)', 
              padding: '0.5rem 1rem', 
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all var(--transition-fast)'
            }}
            onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'; e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)'; e.currentTarget.style.color = '#fca5a5'; }}
            onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'var(--glass-border)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </header>

      {/* Task Manager section */}
      <div className="glass-panel" style={{ padding: '2rem' }}>
        <h2 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Clock size={20} className="text-gradient" /> Your Tasks
        </h2>

        {/* Create Task Form */}
        <form onSubmit={handleCreateTask} style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
          <input 
            type="text" 
            placeholder="What needs to be done?" 
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            style={{ flex: 1 }}
          />
          <button 
            type="submit"
            style={{
              backgroundColor: 'var(--brand-primary)',
              color: 'white',
              border: 'none',
              padding: '0 1.5rem',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontWeight: '500'
            }}
          >
            <Plus size={18} /> Add
          </button>
        </form>

        {/* Task List */}
        {loading ? (
          <div className="flex-center" style={{ padding: '3rem 0' }}>
            <div className="spinner"></div>
          </div>
        ) : tasks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-muted)' }}>
            No tasks found. Create one above!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {tasks.map(task => (
              <div 
                key={task.id} 
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '1rem',
                  backgroundColor: 'var(--bg-tertiary)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--glass-border)',
                  transition: 'all var(--transition-fast)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer' }} onClick={() => toggleTaskStatus(task)}>
                  {task.status === 'done' ? (
                    <CheckCircle2 size={24} style={{ color: 'var(--status-success)', flexShrink: 0 }} />
                  ) : (
                    <Circle size={24} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                  )}
                  <span style={{ 
                    fontSize: '1rem', 
                    color: task.status === 'done' ? 'var(--text-muted)' : 'var(--text-primary)',
                    textDecoration: task.status === 'done' ? 'line-through' : 'none'
                  }}>
                    {task.title}
                  </span>
                </div>
                
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button 
                    onClick={() => deleteTask(task.id)}
                    style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0.25rem' }}
                    title="Delete task"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
