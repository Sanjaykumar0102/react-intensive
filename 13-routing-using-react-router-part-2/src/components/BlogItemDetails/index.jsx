import {useParams} from 'react-router'
import {useState, useEffect} from 'react'
import './index.css'

const BlogItemDetails = () => {
  const [blogData, setBlogData] = useState({})
  const {id} = useParams()
  console.log(id)
  const apiUrl = `https://apis.ccbp.in/blogs/${id}`
  useEffect(() => {
    const getBlogData = async () => {
      const response = await fetch(apiUrl)
      const fetchedData = await response.json()
      const formattedData = {
        uniqueId: fetchedData.id,
        title: fetchedData.title,
        imageUrl: fetchedData.image_url,
        avatarUrl: fetchedData.avatar_url,
        author: fetchedData.author,
        content: fetchedData.content,
        topic: fetchedData.topic,
      }
      console.log(formattedData)
      setBlogData(formattedData)
    }
    getBlogData()
  }, [])

  const renderBlogItemDetails = () => {
    const {title, imageUrl, content, avatarUrl, author} = blogData

    return (
      <div className="blog-item-details-container">
        <h1 className="title">{title}</h1>
        <div className="author-details-container">
          <img className="avatar" src={avatarUrl} alt={author} />
          <span className="name">{author}</span>
        </div>
        <img className="blog-img" src={imageUrl} alt={title} />
        <p className="blog-content">{content}</p>
      </div>
    )
  }

  return <div className="blog-details-container">{renderBlogItemDetails()}</div>
}

export default BlogItemDetails
