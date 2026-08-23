import { useState, useEffect } from 'react'
import ProjectCard from './components/ProjectCard'
import ProjectForm from './components/ProjectForm'
import './App.css'

const STORAGE_KEY = 'portal-projects'

function App() {
  const [projects, setProjects] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : []
  })
  const [showForm, setShowForm] = useState(false)
  const [editingProject, setEditingProject] = useState(null)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects))
  }, [projects])

  const handleSave = (project) => {
    if (editingProject) {
      setProjects(prev =>
        prev.map(p => (p.id === editingProject.id ? { ...project, id: editingProject.id } : p))
      )
    } else {
      setProjects(prev => [{ ...project, id: Date.now() }, ...prev])
    }
    setShowForm(false)
    setEditingProject(null)
  }

  const handleDelete = (id) => {
    if (window.confirm('정말 삭제하시겠습니까?')) {
      setProjects(prev => prev.filter(p => p.id !== id))
    }
  }

  const handleEdit = (project) => {
    setEditingProject(project)
    setShowForm(true)
  }

  const handleCancel = () => {
    setShowForm(false)
    setEditingProject(null)
  }

  return (
    <div className="app">
      <header className="header">
        <h1>My Project Portal</h1>
        <p className="subtitle">Claude Code로 만든 프로젝트 모음</p>
        <button className="btn-add" onClick={() => setShowForm(true)}>
          + 프로젝트 추가
        </button>
      </header>

      {showForm && (
        <div className="modal-overlay" onClick={handleCancel}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <ProjectForm
              onSave={handleSave}
              onCancel={handleCancel}
              initialData={editingProject}
            />
          </div>
        </div>
      )}

      <main className="project-grid">
        {projects.length === 0 ? (
          <div className="empty-state">
            <p>등록된 프로젝트가 없습니다.</p>
            <p>위의 "프로젝트 추가" 버튼을 눌러 시작하세요.</p>
          </div>
        ) : (
          projects.map(project => (
            <ProjectCard
              key={project.id}
              project={project}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))
        )}
      </main>
    </div>
  )
}

export default App
