import {useState, useEffect} from 'react'
import Cookies from 'js-cookie'
import ProductCard from '../ProductCard'
import './index.css'

const AllProductsSection = () => {
  const [productsList, setProductsList] = useState([])

  useEffect(() => {
    const getProducts = async () => {
      const apiUrl = 'https://apis.ccbp.in/products/'
      const jwt_token = Cookies.get('jwt_token')
      const options = {
        headers: {
          Authorization: `Bearer ${jwt_token}`,
        },
        method: 'GET',
      }
      if (response.ok === true) {
        const response = await fetch(apiUrl, options)
        const productsData = await response.json()
        const formattedData = productsData.map(eachProduct => ({
          id: eachProduct.id,
          title: eachProduct.title,
          brand: eachProduct.brand,
          price: eachProduct.price,
          imageUrl: eachProduct.image_url,
          rating: eachProduct.rating,
        }))
        setProductsList(formattedData)
      }
    }
    getProducts()
  }, [])

  const renderProductsList = () => {
    return (
      <div>
        <h1 className='products-list-heading'>All Products</h1>
        <ul className='products-list'>
          {productsList.map(product => (
            <ProductCard productData={product} key={product.id} />
          ))}
        </ul>
      </div>
    )
  }

  return <>{renderProductsList()}</>
}

export default AllProductsSection
