import {Link} from 'react-router'
import './index.css'

const BlogItem = props => {
  const {blogDetails} = props
  const {id, imageUrl, topic, title, avatarUrl, author} = blogDetails
  console.log(id)
  return (
    <Link to={`/blogs/${id}`}>
      <li className="blog-list-item">
        <img className="thumbnail" src={imageUrl} alt={title} />
        <div className="details-container">
          <p className="topic">{topic}</p>
          <p className="blog-item-title">{title}</p>
          <div className="author-details-container">
            <img className="avatar" src={avatarUrl} alt={author} />
            <p className="name">{author}</p>
          </div>
        </div>
      </li>
    </Link>
  )
}

export default BlogItem
