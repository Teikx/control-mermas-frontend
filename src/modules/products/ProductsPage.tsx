import React, { useState, useEffect } from 'react';
import api from '../../api/axiosConfig';
import './Products.css';

interface Producto {
  id: number;
  nombre: string;
  imagen_url?: string;
  alerta_dias_previos?: number;
  alerta_frecuencia?: 'UNICA' | 'DIARIA';
  alerta_al_vencer?: boolean;
}

const initialProductState: Partial<Producto> = {
  nombre: '',
  imagen_url: '',
  alerta_dias_previos: 7,
  alerta_frecuencia: 'DIARIA',
  alerta_al_vencer: true,
};

const ProductsPage: React.FC = () => {
  const [products, setProducts] = useState<Producto[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentProduct, setCurrentProduct] = useState<Partial<Producto>>(initialProductState);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await api.get('/productos');
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const handleOpenModal = (product?: Producto) => {
    if (product) {
      setCurrentProduct(product);
      setIsEditing(true);
    } else {
      setCurrentProduct(initialProductState);
      setIsEditing(false);
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setCurrentProduct(initialProductState);
    setIsEditing(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setCurrentProduct((prev) => ({ ...prev, [name]: checked }));
    } else {
      setCurrentProduct((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...currentProduct,
        alerta_dias_previos: Number(currentProduct.alerta_dias_previos)
      };

      if (isEditing && currentProduct.id) {
        await api.patch(`/productos/${currentProduct.id}`, payload);
      } else {
        await api.post('/productos', payload);
      }
      handleCloseModal();
      fetchProducts();
    } catch (error) {
      console.error('Error saving product:', error);
      alert('Error al guardar el producto');
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este producto?')) {
      try {
        await api.delete(`/productos/${id}`);
        fetchProducts();
      } catch (error) {
        console.error('Error deleting product:', error);
        alert('Error al eliminar el producto');
      }
    }
  };

  return (
    <div className="products-container">
      <div className="header-actions">
        <h1>Catálogo de Productos</h1>
        <button className="btn-primary" onClick={() => handleOpenModal()}>
          + Nuevo Producto
        </button>
      </div>

      <div className="product-grid">
        {products.map((product) => (
          <div className="product-card" key={product.id}>
            <div className="product-image-placeholder">
              {product.imagen_url ? (
                <img src={product.imagen_url} alt={product.nombre} />
              ) : (
                <span>No Imagen</span>
              )}
            </div>
            <h3>{product.nombre}</h3>
            <p>Alerta: {product.alerta_dias_previos} días antes</p>
            <p>Frecuencia: <span className="badge">{product.alerta_frecuencia}</span></p>
            {product.alerta_al_vencer && <p className="badge" style={{ backgroundColor: '#fee2e2', color: '#dc2626' }}>Alerta el día de vencimiento</p>}
            
            <div className="product-actions">
              <button className="btn-edit" onClick={() => handleOpenModal(product)}>Editar</button>
              <button className="btn-danger" onClick={() => handleDelete(product.id)}>Eliminar</button>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>{isEditing ? 'Editar Producto' : 'Crear Producto'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Nombre del Producto *</label>
                <input
                  type="text"
                  name="nombre"
                  value={currentProduct.nombre || ''}
                  onChange={handleChange}
                  required
                  placeholder="Ej: Yogur de Fresa 200g"
                />
              </div>

              <div className="form-group">
                <label>URL de la Imagen</label>
                <input
                  type="text"
                  name="imagen_url"
                  value={currentProduct.imagen_url || ''}
                  onChange={handleChange}
                  placeholder="https://ejemplo.com/imagen.jpg"
                />
              </div>

              <div className="form-group">
                <label>Días previos para alertar</label>
                <input
                  type="number"
                  name="alerta_dias_previos"
                  value={currentProduct.alerta_dias_previos || 0}
                  onChange={handleChange}
                  min="1"
                />
              </div>

              <div className="form-group">
                <label>Frecuencia de la Alerta</label>
                <select
                  name="alerta_frecuencia"
                  value={currentProduct.alerta_frecuencia || 'DIARIA'}
                  onChange={handleChange}
                >
                  <option value="DIARIA">Diaria</option>
                  <option value="UNICA">Única</option>
                </select>
              </div>

              <div className="form-group checkbox">
                <input
                  type="checkbox"
                  name="alerta_al_vencer"
                  id="alerta_al_vencer"
                  checked={currentProduct.alerta_al_vencer || false}
                  onChange={handleChange}
                />
                <label htmlFor="alerta_al_vencer">Notificar el día exacto del vencimiento</label>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={handleCloseModal}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary">
                  {isEditing ? 'Guardar Cambios' : 'Crear Producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductsPage;
