import Cookies from 'js-cookie'
import {Navigate} from 'react-router'

const ProtectedRoute = props => {
  const {children} = props
  console.log(children)
  const jwt_token = Cookies.get('jwt_token')
  if (jwt_token === undefined) {
    return <Navigate to="/login" />
  }

  return children
}

export default ProtectedRoute
