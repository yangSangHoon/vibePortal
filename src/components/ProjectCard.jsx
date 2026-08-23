function ProjectCard({ project, onEdit, onDelete }) {
  const { title, description, deployUrl, githubUrl, thumbnail } = project

  const linkUrl = deployUrl || githubUrl

  return (
    <div className="project-card">
      {thumbnail ? (
        <a href={linkUrl} target="_blank" rel="noopener noreferrer">
          <img className="card-thumbnail" src={thumbnail} alt={title} />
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
          {deployUrl && (
            <a href={deployUrl} target="_blank" rel="noopener noreferrer">
              Live
            </a>
          )}
          {githubUrl && (
            <a href={githubUrl} target="_blank" rel="noopener noreferrer">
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
