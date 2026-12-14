import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.error('[ErrorBoundary]', error);
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
            background: '#eef3f9',
            fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
          }}
        >
          <div
            style={{
              maxWidth: 440,
              width: '100%',
              background: '#ffffff',
              border: '1px solid rgba(11, 92, 173, 0.16)',
              borderRadius: 20,
              padding: '1.75rem',
              textAlign: 'center',
              boxShadow: '0 12px 32px rgba(11, 44, 82, 0.08)',
            }}
          >
            <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.15rem', color: '#0b2c52' }}>
              Terjadi Gangguan Tampilan
            </h1>
            <p style={{ margin: '0 0 1.25rem', fontSize: '0.86rem', color: '#475569', lineHeight: 1.55 }}>
              Maaf, halaman mengalami kendala tak terduga. Silakan muat ulang halaman untuk kembali mengakses layanan.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="btn-pill-dark"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
