import './index.css'

const UserProfile = props => {
  let {userObj, key} = props
  let {imageUrl, name, role} = userObj
  console.log(key)
  return (
    <div className="user-card-container">
      <img src={imageUrl} className="avatar" alt="avatar" />
      <div className="user-details-container">
        <h1 className="user-name">{name}</h1>
        <p className="user-designation">{role}</p>
      </div>
    </div>
  )
}
export default UserProfile
