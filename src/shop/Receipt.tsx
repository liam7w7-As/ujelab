import { useState } from "react";
import { ArrowUpRight, CheckCircle2, Copy, MessageCircle } from "lucide-react";
import { Order, money, orderCode, whatsappMessage, whatsappUrl } from "./model";
export default function Receipt({
  order,
  number,
  demo,
}: {
  order: Order;
  number: string;
  demo: boolean;
}) {
  const [show, setShow] = useState(false),
    [copied, setCopied] = useState(false),
    [fallback, setFallback] = useState(false),
    href = whatsappUrl(number, order),
    message = whatsappMessage(order);
  return (
    <div className="shop-receipt">
      <span className="shop-success-icon">
        <CheckCircle2 size={27} />
      </span>
      <span className="shop-kicker">
        {order.status === "pending"
          ? "SOLICITUD GUARDADA"
          : "SEGUIMIENTO DEL PEDIDO"}
      </span>
      <h2>{orderCode(order.number)}</h2>
      <p>
        {order.status === "pending"
          ? "Tu pedido está pendiente de confirmación. Abre WhatsApp y envía el mensaje para coordinarlo con nuestro equipo."
          : "Abre WhatsApp para consultar la coordinación de este pedido con nuestro equipo."}
      </p>
      <div className="shop-receipt-total">
        <span>Total de productos</span>
        <strong>{money(order.total_cents)}</strong>
      </div>
      {demo ? (
        <>
          <p className="shop-demo-notice">
            Demostración: el pedido se guardó solo en este navegador.
          </p>
          <button className="shop-primary" onClick={() => setShow(!show)}>
            <MessageCircle size={18} />
            Ver mensaje de prueba
          </button>
        </>
      ) : href ? (
        <a
          className="shop-primary shop-whatsapp"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle size={18} />
          Abrir WhatsApp
          <ArrowUpRight size={17} />
        </a>
      ) : (
        <p>
          El contacto de WhatsApp todavía no está disponible. Tu solicitud
          permanece en Mis pedidos.
        </p>
      )}
      <button
        className="shop-text-button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(message);
            setCopied(true);
          } catch {
            setFallback(true);
          }
        }}
      >
        <Copy size={14} />
        {copied ? "Mensaje copiado" : "Copiar mensaje"}
      </button>
      {(show || fallback) && (
        <label className="shop-message-preview">
          Mensaje para WhatsApp
          <textarea
            readOnly
            value={message}
            rows={12}
            onFocus={(e) => e.target.select()}
          />
        </label>
      )}
      <small>
        {order.status === "pending"
          ? "La solicitud todavía no reserva existencias ni registra un pago. "
          : "Consulta el estado del pago y la entrega en Mis pedidos. "}
        El envío, si corresponde, se acuerda por separado.
      </small>
    </div>
  );
}
