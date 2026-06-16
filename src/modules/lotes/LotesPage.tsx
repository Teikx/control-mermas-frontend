import React, { useState, useEffect } from 'react';
import api from '../../api/axiosConfig';
import '../products/Products.css'; // Reutilizando estilos base

interface Producto {
  id: number;
  nombre: string;
}

interface Lote {
  id: number;
  producto_id: number;
  cantidad_inicial: number;
  cantidad_actual: number;
  fecha_vencimiento: string;
  estado: 'ACTIVO' | 'REVISADO';
  producto: Producto;
}

const LotesPage: React.FC = () => {
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentLote, setCurrentLote] = useState<Partial<Lote>>({ cantidad_inicial: 0, fecha_vencimiento: '' });
  const [mermaModal, setMermaModal] = useState<{ isOpen: boolean; loteId: number | null }>({ isOpen: false, loteId: null });
  const [cantidadMerma, setCantidadMerma] = useState(0);

  useEffect(() => {
    fetchLotes();
    fetchProductos();
  }, []);

  const fetchLotes = async () => {
    try {
      const response = await api.get('/lotes-inventario');
      setLotes(response.data);
    } catch (error) {
      console.error('Error fetching lotes:', error);
    }
  };

  const fetchProductos = async () => {
    try {
      const response = await api.get('/productos');
      setProductos(response.data);
    } catch (error) {
      console.error('Error fetching productos:', error);
    }
  };

  const handleCreateLote = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/lotes-inventario', currentLote);
      setIsModalOpen(false);
      setCurrentLote({ cantidad_inicial: 0, fecha_vencimiento: '' });
      fetchLotes();
    } catch (error) {
      console.error('Error creating lote:', error);
    }
  };

  const handleRegistrarMerma = async () => {
    if (!mermaModal.loteId) return;
    try {
      await api.post(`/lotes-inventario/${mermaModal.loteId}/registrar-merma`, { cantidad_mermada: cantidadMerma });
      setMermaModal({ isOpen: false, loteId: null });
      setCantidadMerma(0);
      fetchLotes();
    } catch (error) {
      console.error('Error registering merma:', error);
    }
  };

  const handleMarcarRevisado = async (id: number) => {
    try {
      await api.patch(`/lotes-inventario/${id}/marcar-revisado`);
      fetchLotes();
    } catch (error) {
      console.error('Error marking reviewed:', error);
    }
  };

  return (
    <div className="products-container">
      <div className="header-actions">
        <h1>Inventario de Lotes</h1>
        <button className="btn-primary" onClick={() => setIsModalOpen(true)}>+ Nuevo Lote</button>
      </div>

      <table style={{ width: '100%', background: 'white', borderRadius: '8px', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: '#f0f9ff' }}>
            <th style={{ padding: '1rem', textAlign: 'left' }}>Producto</th>
            <th style={{ padding: '1rem', textAlign: 'left' }}>Cant. Inicial</th>
            <th style={{ padding: '1rem', textAlign: 'left' }}>Cant. Actual</th>
            <th style={{ padding: '1rem', textAlign: 'left' }}>Vencimiento</th>
            <th style={{ padding: '1rem', textAlign: 'left' }}>Estado</th>
            <th style={{ padding: '1rem', textAlign: 'left' }}>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {lotes.map((lote) => (
            <tr key={lote.id} style={{ borderBottom: '1px solid #e0f2fe' }}>
              <td style={{ padding: '1rem' }}>{lote.producto.nombre}</td>
              <td style={{ padding: '1rem' }}>{lote.cantidad_inicial}</td>
              <td style={{ padding: '1rem' }}>{lote.cantidad_actual}</td>
              <td style={{ padding: '1rem' }}>{lote.fecha_vencimiento}</td>
              <td style={{ padding: '1rem' }}>
                <span className={`badge ${lote.estado === 'ACTIVO' ? '' : 'reviewed'}`}>{lote.estado}</span>
              </td>
              <td style={{ padding: '1rem' }}>
                {lote.estado === 'ACTIVO' && (
                  <>
                    <button className="btn-edit" style={{ marginRight: '0.5rem' }} onClick={() => setMermaModal({ isOpen: true, loteId: lote.id })}>Merma</button>
                    <button className="btn-secondary" onClick={() => handleMarcarRevisado(lote.id)}>OK</button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Modal de Crear Lote */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Registrar Nuevo Lote</h2>
            <form onSubmit={handleCreateLote}>
              <div className="form-group">
                <label>Producto</label>
                <select onChange={(e) => setCurrentLote({ ...currentLote, producto_id: Number(e.target.value) })} required>
                  <option value="">Selecciona producto</option>
                  {productos.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Cantidad Inicial</label>
                <input type="number" onChange={(e) => setCurrentLote({ ...currentLote, cantidad_inicial: Number(e.target.value) })} required />
              </div>
              <div className="form-group">
                <label>Fecha Vencimiento</label>
                <input type="date" onChange={(e) => setCurrentLote({ ...currentLote, fecha_vencimiento: e.target.value })} required />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)}>Cancelar</button>
                <button type="submit" className="btn-primary">Registrar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Merma */}
      {mermaModal.isOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Registrar Merma</h2>
            <div className="form-group">
              <label>Cantidad Mermada</label>
              <input type="number" value={cantidadMerma} onChange={(e) => setCantidadMerma(Number(e.target.value))} />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={() => setMermaModal({ isOpen: false, loteId: null })}>Cancelar</button>
              <button type="button" className="btn-primary" onClick={handleRegistrarMerma}>Confirmar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LotesPage;
