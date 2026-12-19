import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Route, Routes, useParams } from 'react-router-dom'
import { CartProvider } from './context/CartProvider.jsx'
import { useCart } from './context/useCart.js'
import { getCategories, getProduct, getProducts } from './lib/api.js'
import './App.css'

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})
const EMPTY_PRODUCTS = []

function Icon({ name, size = 20 }) {
  const paths = {
    bag: <><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />,
    plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
    minus: <path d="M5 12h14" />,
    close: <><path d="m18 6-12 12" /><path d="m6 6 12 12" /></>,
    check: <path d="m5 12 4 4L19 6" />,
  }

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  )
}

function Header() {
  const { count } = useCart()

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="wordmark" to="/" aria-label="Morrow home">
          morrow<span>.</span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/" end>Shop</NavLink>
          <a href="/#our-story">Our story</a>
        </nav>
        <Link className="cart-link" to="/cart" aria-label={`Shopping bag, ${count} items`}>
          <span className="cart-label">Bag</span>
          <Icon name="bag" size={19} />
          <span className="cart-count">{count}</span>
        </Link>
      </div>
    </header>
  )
}

function ProductImage({ product, className = '' }) {
  const [failed, setFailed] = useState(false)

  return (
    <div className={`product-image ${className}`}>
      {!failed ? (
        <img
          src={product.image}
          alt={product.title}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="image-fallback" aria-label="Product image unavailable">
          <span>{product.title.slice(0, 1)}</span>
        </div>
      )}
    </div>
  )
}

function Rating({ rating }) {
  if (!rating) return null

  return (
    <span className="rating">
      <Icon name="star" size={14} />
      {Number(rating.rate).toFixed(1)}
      <span className="rating-count">({rating.count})</span>
    </span>
  )
}

function ProductCard({ product, index = 0 }) {
  const { addItem, items } = useCart()
  const inCart = items.some((item) => item.id === product.id)

  return (
    <article className="product-card" style={{ '--card-index': index }}>
      <Link to={`/product/${product.id}`} className="card-image-link" aria-label={`View ${product.title}`}>
        <ProductImage product={product} />
        <span className="card-view">View details <Icon name="arrow" size={15} /></span>
      </Link>
      <div className="product-card-info">
        <div className="card-category">{product.category}</div>
        <Link className="product-title" to={`/product/${product.id}`}>{product.title}</Link>
        <div className="product-card-meta">
          <span className="product-price">{currency.format(product.price)}</span>
          <Rating rating={product.rating} />
        </div>
        <button className={`quick-add ${inCart ? 'is-added' : ''}`} onClick={() => addItem(product)}>
          <span>{inCart ? 'Add another' : 'Add to bag'}</span>
          <Icon name={inCart ? 'check' : 'plus'} size={17} />
        </button>
      </div>
    </article>
  )
}

function CatalogPage() {
  const [catalog, setCatalog] = useState({ key: -1, products: [], loading: true, error: '' })
  const [categories, setCategories] = useState([])
  const [categoryError, setCategoryError] = useState('')
  const [category, setCategory] = useState('all')
  const [sort, setSort] = useState('featured')
  const [search, setSearch] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getProducts(controller.signal)
      .then((products) => setCatalog({ key: retry, products, loading: false, error: '' }))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setCatalog({ key: retry, products: [], loading: false, error: requestError.message })
        }
      })
    return () => controller.abort()
  }, [retry])

  useEffect(() => {
    const controller = new AbortController()
    getCategories(controller.signal)
      .then(setCategories)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setCategoryError(requestError.message)
      })
    return () => controller.abort()
  }, [])

  const loading = catalog.key !== retry || catalog.loading
  const error = catalog.key === retry ? catalog.error : ''
  const products = catalog.key === retry ? catalog.products : EMPTY_PRODUCTS

  const visibleProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    const result = products.filter((product) => {
      const matchesCategory = category === 'all' || product.category === category
      const matchesSearch = !normalizedSearch || product.title.toLowerCase().includes(normalizedSearch)
      return matchesCategory && matchesSearch
    })

    if (sort === 'low') result.sort((a, b) => a.price - b.price)
    if (sort === 'high') result.sort((a, b) => b.price - a.price)
    return result
  }, [category, products, search, sort])

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" />A little more considered</div>
          <h1>Good things<br />for <em>every day.</em></h1>
          <p>Thoughtful finds, everyday favorites, and little things that make life feel a bit more yours.</p>
          <a className="button button-dark" href="#catalog">Explore the collection <Icon name="arrow" size={17} /></a>
          <div className="hero-note"><span className="hero-note-dot" />Curated for the way you live</div>
        </div>
        <div className="hero-art" aria-label="A curated selection of everyday products">
          <div className="art-sun" />
          <div className="art-ring" />
          <div className="art-label">THE<br />EVERYDAY<br />EDIT <span>№ 01</span></div>
          {products[0] && (
            <div className="hero-product hero-product-main">
              <img src={products[0].image} alt="" />
            </div>
          )}
          {products[1] && (
            <div className="hero-product hero-product-small">
              <img src={products[1].image} alt="" />
            </div>
          )}
          <div className="art-caption">Made for your<br />everyday rituals.</div>
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
        </div>
        <div className="hero-index">01 <span>/</span> 04</div>
      </section>

      <section className="value-strip" id="our-story">
        <div><span className="value-number">01</span><p>Good design,<br /><strong>no fuss.</strong></p></div>
        <span className="value-divider" />
        <div><span className="value-number">02</span><p>Little joys for<br /><strong>every day.</strong></p></div>
        <span className="value-divider" />
        <div><span className="value-number">03</span><p>Find your new<br /><strong>favorite thing.</strong></p></div>
        <span className="strip-aside">A FEW OF OUR<br />FAVORITE THINGS <span>↘</span></span>
      </section>

      <main className="catalog-section" id="catalog">
        <div className="section-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" />The collection</div>
            <h2>Find your <em>something.</em></h2>
          </div>
          <p>Well-made things you'll reach for<br className="desktop-break" /> again and again.</p>
        </div>

        <div className="catalog-tools">
          <label className="search-field">
            <Icon name="search" size={18} />
            <input
              type="search"
              placeholder="Search the collection"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search products by title"
            />
            {search && <button className="clear-search" onClick={() => setSearch('')} aria-label="Clear search"><Icon name="close" size={15} /></button>}
          </label>
          <div className="catalog-selects">
            <label className="select-wrap">
              <span className="sr-only">Filter by category</span>
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="all">All categories</option>
                {categories.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label className="select-wrap">
              <span className="sr-only">Sort products</span>
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="featured">Featured</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
              </select>
            </label>
          </div>
        </div>
        {categoryError && <p className="inline-notice" role="status">Category filters are temporarily unavailable. {categoryError}</p>}

        {loading ? (
          <div className="product-grid" aria-label="Loading products">
            {Array.from({ length: 8 }, (_, index) => <div className="skeleton-card" key={index}><div /><span /><span /></div>)}
          </div>
        ) : error ? (
          <div className="state-panel error-panel" role="alert">
            <span className="state-kicker">A small hiccup</span>
            <h3>We couldn't load the collection.</h3>
            <p>{error}</p>
            <button className="button button-dark" onClick={() => setRetry((value) => value + 1)}>Try again <Icon name="arrow" size={17} /></button>
          </div>
        ) : visibleProducts.length ? (
          <>
            <div className="results-line"><span>{visibleProducts.length} things to love</span><span>01 — {String(visibleProducts.length).padStart(2, '0')}</span></div>
            <div className="product-grid">
              {visibleProducts.map((product, index) => <ProductCard key={product.id} product={product} index={index} />)}
            </div>
          </>
        ) : (
          <div className="state-panel empty-results">
            <span className="state-kicker">Nothing here (yet)</span>
            <h3>No products match that search.</h3>
            <p>Try a different title or browse the full collection.</p>
            <button className="text-button" onClick={() => { setSearch(''); setCategory('all') }}>Clear filters <Icon name="arrow" size={16} /></button>
          </div>
        )}
      </main>
      <Footer />
    </>
  )
}

function ProductDetailPage() {
  const { id } = useParams()
  const [response, setResponse] = useState({ id: null, product: null, loading: true, error: '' })
  const [added, setAdded] = useState(false)
  const { addItem } = useCart()

  useEffect(() => {
    const controller = new AbortController()
    getProduct(id, controller.signal)
      .then((product) => setResponse({ id, product, loading: false, error: '' }))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setResponse({ id, product: null, loading: false, error: requestError.message })
        }
      })
    return () => controller.abort()
  }, [id])

  const loading = response.id !== id || response.loading
  const product = response.id === id ? response.product : null
  const error = response.id === id ? response.error : ''

  if (loading) return <main className="detail-state"><div className="loading-mark" /><p>Finding your something...</p></main>
  if (error || !product) {
    return (
      <main className="state-panel detail-state" role="alert">
        <span className="state-kicker">A little detour</span>
        <h3>{error ? "We couldn't find that product." : 'That product is not here.'}</h3>
        {error && <p>{error}</p>}
        <Link className="button button-dark" to="/">Back to the collection <Icon name="arrow" size={17} /></Link>
      </main>
    )
  }

  function handleAdd() {
    addItem(product)
    setAdded(true)
    window.setTimeout(() => setAdded(false), 1800)
  }

  return (
    <>
      <main className="detail-page">
        <div className="breadcrumbs"><Link to="/">Shop</Link><span>/</span><span>{product.category}</span></div>
        <div className="detail-layout">
          <div className="detail-image-wrap"><ProductImage product={product} /></div>
          <div className="detail-copy">
            <div className="eyebrow"><span className="eyebrow-line" />{product.category}</div>
            <h1>{product.title}</h1>
            <div className="detail-rating"><Rating rating={product.rating} /><span className="rating-caption">A customer favorite</span></div>
            <div className="detail-price">{currency.format(product.price)}</div>
            <p className="detail-description">{product.description}</p>
            <div className="detail-rule" />
            <button className="button button-dark detail-add" onClick={handleAdd}>
              {added ? 'Added to your bag' : 'Add to bag'}
              <Icon name={added ? 'check' : 'arrow'} size={18} />
            </button>
            <p className="shipping-note">A lovely choice. Ready to make it yours?</p>
            <div className="detail-footnote"><span>01</span> Thoughtfully selected. Made to be lived with.</div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}

function CartPage() {
  const { items, count, subtotal, changeQuantity, removeItem } = useCart()

  return (
    <>
      <main className="cart-page">
        <div className="eyebrow"><span className="eyebrow-line" />Your selections</div>
        <div className="cart-heading">
          <h1>Your bag<span>.</span></h1>
          <span>{count} {count === 1 ? 'item' : 'items'}</span>
        </div>
        {!items.length ? (
          <div className="empty-cart">
            <div className="empty-bag-icon"><Icon name="bag" size={33} /></div>
            <span className="state-kicker">It's a little quiet in here</span>
            <h2>Your bag is waiting<br />for something lovely.</h2>
            <p>Take a look around. Your next favorite might be just a scroll away.</p>
            <Link className="button button-dark" to="/">Continue shopping <Icon name="arrow" size={17} /></Link>
          </div>
        ) : (
          <div className="cart-layout">
            <section className="cart-items" aria-label="Items in your shopping bag">
              <div className="cart-table-head"><span>Item</span><span>Quantity</span><span>Total</span></div>
              {items.map((item) => (
                <article className="cart-item" key={item.id}>
                  <Link to={`/product/${item.id}`} className="cart-item-image"><ProductImage product={item} /></Link>
                  <div className="cart-item-info">
                    <span className="card-category">{item.category}</span>
                    <Link to={`/product/${item.id}`} className="cart-item-title">{item.title}</Link>
                    <span className="cart-item-price">{currency.format(item.price)} each</span>
                    <button className="remove-item" onClick={() => removeItem(item.id)}>Remove <Icon name="close" size={13} /></button>
                  </div>
                  <div className="quantity-control" aria-label={`Quantity for ${item.title}`}>
                    <button onClick={() => changeQuantity(item.id, -1)} disabled={item.quantity <= 1} aria-label={`Decrease ${item.title} quantity`}><Icon name="minus" size={14} /></button>
                    <span aria-live="polite">{item.quantity}</span>
                    <button onClick={() => changeQuantity(item.id, 1)} aria-label={`Increase ${item.title} quantity`}><Icon name="plus" size={14} /></button>
                  </div>
                  <strong className="cart-line-total">{currency.format(item.price * item.quantity)}</strong>
                </article>
              ))}
              <Link className="continue-link" to="/"><span>←</span> Continue shopping</Link>
            </section>
            <aside className="order-summary">
              <div className="summary-title">A little summary</div>
              <div className="summary-row"><span>Subtotal</span><span>{currency.format(subtotal)}</span></div>
              <div className="summary-row"><span>Shipping</span><span>Calculated at checkout</span></div>
              <div className="summary-divider" />
              <div className="summary-row summary-total"><span>Total</span><strong>{currency.format(subtotal)}</strong></div>
              <button className="button button-dark checkout-button" onClick={() => window.alert('Thanks for shopping with Morrow! Checkout is a demo for this project.')}>Continue to checkout <Icon name="arrow" size={17} /></button>
              <p className="summary-note">The good stuff is almost yours.</p>
            </aside>
          </div>
        )}
      </main>
      <Footer />
    </>
  )
}

function NotFoundPage() {
  return (
    <>
      <main className="state-panel not-found">
        <span className="state-kicker">404 · Page not found</span>
        <h1>Looks like<br /><em>you wandered.</em></h1>
        <p>That page isn't part of our little collection.</p>
        <Link className="button button-dark" to="/">Back to the good things <Icon name="arrow" size={17} /></Link>
      </main>
      <Footer />
    </>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <Link className="wordmark" to="/">morrow<span>.</span></Link>
      <span>Good things, for every day.</span>
      <span className="footer-note">A STORE FOR THE LITTLE THINGS <span>© 2025</span></span>
    </footer>
  )
}

function App() {
  return (
    <CartProvider>
      <Header />
      <Routes>
        <Route path="/" element={<CatalogPage />} />
        <Route path="/product/:id" element={<ProductDetailPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </CartProvider>
  )
}

export default App
