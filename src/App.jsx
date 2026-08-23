import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase'
import ProjectCard from './components/ProjectCard'
import ProjectForm from './components/ProjectForm'
import './App.css'

function App() {
  const [projects, setProjects] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingProject, setEditingProject] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchProjects()
  }, [])

  const fetchProjects = async () => {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false })
    if (!error) setProjects(data)
    setLoading(false)
  }

  const uploadThumbnail = async (file) => {
    const ext = file.name.split('.').pop()
    const fileName = `${Date.now()}.${ext}`
    const { error } = await supabase.storage
      .from('thumbnails')
      .upload(fileName, file)
    if (error) throw error
    const { data } = supabase.storage
      .from('thumbnails')
      .getPublicUrl(fileName)
    return data.publicUrl
  }

  const handleSave = async (project, thumbnailFile) => {
    let thumbnailUrl = project.thumbnail_url

    if (thumbnailFile) {
      thumbnailUrl = await uploadThumbnail(thumbnailFile)
    }

    const row = {
      title: project.title,
      description: project.description,
      deploy_url: project.deploy_url,
      github_url: project.github_url,
      thumbnail_url: thumbnailUrl || null,
    }

    if (editingProject) {
      const { data, error } = await supabase
        .from('projects')
        .update(row)
        .eq('id', editingProject.id)
        .select()
        .single()
      if (!error) {
        setProjects(prev => prev.map(p => (p.id === data.id ? data : p)))
      }
    } else {
      const { data, error } = await supabase
        .from('projects')
        .insert(row)
        .select()
        .single()
      if (!error) {
        setProjects(prev => [data, ...prev])
      }
    }

    setShowForm(false)
    setEditingProject(null)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('정말 삭제하시겠습니까?')) return
    const { error } = await supabase.from('projects').delete().eq('id', id)
    if (!error) {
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
        {loading ? (
          <div className="empty-state"><p>불러오는 중...</p></div>
        ) : projects.length === 0 ? (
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
