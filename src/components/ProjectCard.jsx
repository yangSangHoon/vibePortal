function ProjectCard({ project, onEdit, onDelete }) {
  const { title, description, deploy_url, github_url, thumbnail_url } = project

  const linkUrl = deploy_url || github_url

  return (
    <div className="project-card">
      {thumbnail_url ? (
        <a href={linkUrl} target="_blank" rel="noopener noreferrer">
          <img className="card-thumbnail" src={thumbnail_url} alt={title} />
        </a>
      ) : (
        <a href={linkUrl} target="_blank" rel="noopener noreferrer">
          <div className="card-thumbnail-placeholder">
            {title?.charAt(0)?.toUpperCase() || '?'}
          </div>
        </a>
      )}

      <div className="card-body">
        <h3 className="card-title">{title}</h3>
        {description && <p className="card-description">{description}</p>}

        <div className="card-links">
          {deploy_url && (
            <a href={deploy_url} target="_blank" rel="noopener noreferrer">
              Live
            </a>
          )}
          {github_url && (
            <a href={github_url} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          )}
        </div>

        <div className="card-actions">
          <button className="btn-edit" onClick={() => onEdit(project)}>
            수정
          </button>
          <button className="btn-delete" onClick={() => onDelete(project.id)}>
            삭제
          </button>
        </div>
      </div>
    </div>
  )
}

export default ProjectCard
