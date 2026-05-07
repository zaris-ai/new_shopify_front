import React from "react";
import { Link } from "react-router-dom";
import { buildShopifyUrl } from "../../lib/navigation";

/**
 * NavigationCard - A card for navigating between analytics sections
 * 
 * @param {string} title - Card title
 * @param {string} description - Card description
 * @param {string} href - Link destination
 * @param {React.ReactNode} icon - Icon component
 * @param {string} accentColor - Custom accent color
 */
export default function NavigationCard({ title, description, href, icon, accentColor }) {
  const cardStyle = {
    background: 'var(--color-surface)',
    borderRadius: 'var(--radius-lg)',
    padding: 'var(--space-6)',
    boxShadow: 'var(--shadow-sm)',
    border: '1px solid rgba(133, 14, 53, 0.06)',
    transition: 'all 0.25s ease',
    cursor: 'pointer',
    textDecoration: 'none',
    display: 'block',
    position: 'relative',
    overflow: 'hidden',
  };

  const accentLineStyle = {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '3px',
    background: accentColor || 'linear-gradient(90deg, var(--color-primary) 0%, var(--color-secondary) 100%)',
    opacity: 0,
    transition: 'opacity 0.25s ease',
  };

  const iconContainerStyle = {
    width: '48px',
    height: '48px',
    borderRadius: 'var(--radius-md)',
    background: 'linear-gradient(135deg, var(--color-accent-light) 0%, var(--color-accent) 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 'var(--space-4)',
    transition: 'transform 0.25s ease',
  };

  const titleStyle = {
    fontSize: 'var(--font-size-lg)',
    fontWeight: 600,
    color: 'var(--color-text-primary)',
    margin: '0 0 var(--space-2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  };

  const arrowStyle = {
    fontSize: '18px',
    opacity: 0,
    transform: 'translateX(-10px)',
    transition: 'all 0.25s ease',
    color: 'var(--color-primary)',
  };

  const descriptionStyle = {
    fontSize: 'var(--font-size-sm)',
    color: 'var(--color-text-subdued)',
    margin: 0,
    lineHeight: 1.5,
  };

  const [isHovered, setIsHovered] = React.useState(false);

  return (
    <Link
      to={buildShopifyUrl(href)}
      style={{
        ...cardStyle,
        boxShadow: isHovered ? 'var(--shadow-lg)' : 'var(--shadow-sm)',
        transform: isHovered ? 'translateY(-4px)' : 'none',
        borderColor: isHovered ? 'var(--color-primary)' : 'rgba(133, 14, 53, 0.06)',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div style={{ ...accentLineStyle, opacity: isHovered ? 1 : 0 }} />
      <div style={{ ...iconContainerStyle, transform: isHovered ? 'scale(1.05)' : 'none' }}>
        {icon}
      </div>
      <div style={titleStyle}>
        <span>{title}</span>
        <span style={{ ...arrowStyle, opacity: isHovered ? 1 : 0, transform: isHovered ? 'translateX(0)' : 'translateX(-10px)' }}>
          →
        </span>
      </div>
      <p style={descriptionStyle}>{description}</p>
    </Link>
  );
}
