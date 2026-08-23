import { useState } from 'react'

function ProjectForm({ onSave, onCancel, initialData }) {
  const [form, setForm] = useState({
    title: initialData?.title || '',
    description: initialData?.description || '',
    deploy_url: initialData?.deploy_url || '',
    github_url: initialData?.github_url || '',
    thumbnail_url: initialData?.thumbnail_url || '',
  })
  const [thumbnailFile, setThumbnailFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(initialData?.thumbnail_url || '')
  const [saving, setSaving] = useState(false)

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setThumbnailFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    setSaving(true)
    try {
      await onSave(form, thumbnailFile)
    } finally {
      setSaving(false)
    }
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
          name="deploy_url"
          value={form.deploy_url}
          onChange={handleChange}
          placeholder="https://example.com"
        />
      </div>

      <div className="form-group">
        <label>GitHub URL</label>
        <input
          name="github_url"
          value={form.github_url}
          onChange={handleChange}
          placeholder="https://github.com/..."
        />
      </div>

      <div className="form-group">
        <label>썸네일 이미지</label>
        <input type="file" accept="image/*" onChange={handleFileChange} />
        {previewUrl && (
          <div className="thumbnail-preview">
            <img src={previewUrl} alt="미리보기" />
          </div>
        )}
      </div>

      <div className="form-actions">
        <button type="submit" className="btn-save" disabled={saving}>
          {saving ? '저장 중...' : initialData ? '수정' : '등록'}
        </button>
        <button type="button" className="btn-cancel" onClick={onCancel}>
          취소
        </button>
      </div>
    </form>
  )
}

export default ProjectForm
