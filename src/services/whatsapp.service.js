/**
 * whatsapp.service.js
 * Construye el deep link wa.me con el texto del pedido codificado.
 *
 * REGLA CRÍTICA: Este servicio se llama DESPUÉS de que la Venta está persitida
 * en la BD y se tiene el id_venta. Nunca antes.
 */

/**
 * @param {object} venta - Objeto Venta con id
 * @param {Array}  detalles - Array de { nombre, cantidad, precio_unitario }
 * @param {string} whatsappVendedor - Número sin '+' ni espacios. Ej: 59171234567
 * @returns {string} URL wa.me con texto pre-codificado
 */
const generarLink = (venta, detalles, whatsappVendedor) => {
  const lineasItems = detalles.map((d) => {
    const subtotal = (parseFloat(d.precio_unitario) * d.cantidad).toFixed(2);
    return `- ${d.nombre} x${d.cantidad} — Bs. ${parseFloat(d.precio_unitario).toFixed(2)} c/u (Bs. ${subtotal})`;
  });

  const total = detalles
    .reduce((acc, d) => acc + parseFloat(d.precio_unitario) * d.cantidad, 0)
    .toFixed(2);

  const texto = [
    `🛒 Pedido #${venta.id} — EMPRENDE-FLOW IA`,
    '',
    ...lineasItems,
    '',
    `TOTAL: Bs. ${total}`,
    '',
    `✅ Para confirmar, ve al sistema con ID de pedido: ${venta.id}`,
  ].join('\n');

  return `https://wa.me/${whatsappVendedor}?text=${encodeURIComponent(texto)}`;
};

module.exports = { generarLink };
