import { useState } from 'react'

function ProjectForm({ onSave, onCancel, initialData }) {
  const [form, setForm] = useState({
    title: initialData?.title || '',
    description: initialData?.description || '',
    deployUrl: initialData?.deployUrl || '',
    githubUrl: initialData?.githubUrl || '',
    thumbnail: initialData?.thumbnail || '',
  })

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      setForm(prev => ({ ...prev, thumbnail: ev.target.result }))
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    onSave(form)
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2 className="form-title">
        {initialData ? '프로젝트 수정' : '새 프로젝트 등록'}
      </h2>

      <div className="form-group">
        <label>제목 *</label>
        <input
          name="title"
          value={form.title}
          onChange={handleChange}
          placeholder="프로젝트 이름"
          required
        />
      </div>

      <div className="form-group">
        <label>설명</label>
        <textarea
          name="description"
          value={form.description}
          onChange={handleChange}
          placeholder="간단한 프로젝트 설명"
        />
      </div>

      <div className="form-group">
        <label>배포 URL</label>
        <input
          name="deployUrl"
          value={form.deployUrl}
          onChange={handleChange}
          placeholder="https://example.com"
        />
      </div>

      <div className="form-group">
        <label>GitHub URL</label>
        <input
          name="githubUrl"
          value={form.githubUrl}
          onChange={handleChange}
          placeholder="https://github.com/..."
        />
      </div>

      <div className="form-group">
        <label>썸네일 이미지</label>
        <input type="file" accept="image/*" onChange={handleFileChange} />
        {form.thumbnail && (
          <div className="thumbnail-preview">
            <img src={form.thumbnail} alt="미리보기" />
          </div>
        )}
      </div>

      <div className="form-actions">
        <button type="submit" className="btn-save">
          {initialData ? '수정' : '등록'}
        </button>
        <button type="button" className="btn-cancel" onClick={onCancel}>
          취소
        </button>
      </div>
    </form>
  )
}

export default ProjectForm
