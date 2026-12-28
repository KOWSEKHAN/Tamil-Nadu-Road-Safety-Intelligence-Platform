
import { Menu, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Header({ onMenuClick, showBackToCities = false }) {
  return (
    <header
      style={{
        background: 'var(--color-white)',
        borderBottom: '1px solid var(--color-border)',
        position: 'sticky',
        top: 0,
        zIndex: 900,
        width: '100%',
      }}
    >
      <style>
        {`
          .government-header-inner {
            width: 100%;
            min-height: 118px;
            padding: 16px 28px;
            display: flex;
            align-items: center;
            box-sizing: border-box;
          }

          .government-header-left {
            display: flex;
            align-items: center;
            gap: 14px;
            width: 50%;
            flex: 0 0 50%;
            min-width: 0;
          }

          .government-header-brand {
            display: flex;
            align-items: center;
            gap: 14px;
            color: var(--color-text-main);
            text-decoration: none;
            min-width: 0;
          }

          .government-header-logo {
            height: 88px;
            width: auto;
            max-width: 96px;
            object-fit: contain;
            flex-shrink: 0;
          }

          .government-header-title {
            font-weight: 700;
            font-size: 1.28rem;
            line-height: 1.3;
            color: var(--color-text-main);
          }

          .government-header-right {
            display: flex;
            align-items: center;
            width: 50%;
            flex: 0 0 50%;
            min-width: 0;
            padding-left: 24px;
            box-sizing: border-box;
          }

          .government-header-quote {
            display: flex;
            align-items: center;
            gap: 16px;
            padding-left: 20px;
            border-left: 1px solid var(--color-border);
            min-width: 0;
          }

          .government-header-thiruvalluvar {
            height: 94px;
            width: auto;
            max-width: 110px;
            object-fit: contain;
            flex-shrink: 0;
            display: block;
          }

          .government-header-tamil {
            font-size: 0.98rem;
            line-height: 1.7;
            color: #C84646;
            font-weight: 600;
            text-align: left;
            white-space: normal;
          }

          @media (max-width: 900px) {
            .government-header-inner {
              padding: 12px 18px;
            }

            .government-header-left {
              width: 50%;
              flex-basis: 50%;
            }

            .government-header-right {
              width: 50%;
              flex-basis: 50%;
              padding-left: 8px;
            }

            .government-header-logo {
              height: 58px;
            }

            .government-header-title {
              font-size: 0.92rem;
            }

            .government-header-thiruvalluvar {
              height: 62px;
            }

            .government-header-quote {
              gap: 10px;
              padding-left: 10px;
            }

            .government-header-tamil {
              font-size: 0.75rem;
            }
          }

          @media (max-width: 650px) {
            .government-header-inner {
              flex-direction: column;
              align-items: stretch;
              gap: 14px;
              padding: 14px 16px;
            }

            .government-header-left,
            .government-header-right {
              width: 100%;
              flex-basis: 100%;
            }

            .government-header-right {
              padding-left: 0;
            }

            .government-header-quote {
              padding-left: 12px;
            }

            .government-header-logo {
              height: 56px;
            }

            .government-header-thiruvalluvar {
              height: 64px;
            }

            .government-header-title {
              font-size: 0.95rem;
            }

            .government-header-tamil {
              font-size: 0.78rem;
            }
          }
        `}
      </style>

      <div className="government-header-inner">

        {/* LEFT: Government Logo + Platform Title */}
        <div className="government-header-left">

          {onMenuClick && (
            <button
              type="button"
              onClick={onMenuClick}
              aria-label="Toggle navigation sidebar"
              className="btn btn-secondary btn-sm"
              style={{
                padding: '8px 10px',
                flexShrink: 0,
              }}
            >
              <Menu size={18} />
            </button>
          )}

          <Link to="/" className="government-header-brand">

            <img
              src="/images/tamilnadu-logo.png"
              alt="Tamil Nadu Road Safety Intelligence Platform"
              className="government-header-logo"
            />

            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  color: 'var(--color-primary)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  marginBottom: '4px',
                }}
              >
                TAMIL NADU ROAD SAFETY INTELLIGENCE PLATFORM
              </div>

              <div className="government-header-title">
                Predictive Geospatial Intelligence for Road Accident Risk Assessment
              </div>
            </div>

          </Link>
        </div>

        {/* RIGHT: Thiruvalluvar + Tamil Couplet */}
        <div className="government-header-right">
          {showBackToCities && (
            <Link
              to="/"
              className="btn btn-secondary btn-sm"
              style={{ marginRight: '14px', flexShrink: 0 }}
            >
              <ArrowLeft size={15} />
              All Cities
            </Link>
          )}

          <div className="government-header-quote">

            {/* Thiruvalluvar Image */}
            <img
              src="/images/thiruvalluvar.png"
              alt="Thiruvalluvar"
              className="government-header-thiruvalluvar"
            />

            {/* Tamil Thirukkural */}
            <div className="government-header-tamil tamil-text">
              <div>
                எதிரதாக் காக்கும் அறிவினார்க் கில்லை
              </div>

              <div>
                அதிர வருவதோர் நோய்.
              </div>
            </div>

          </div>
        </div>

      </div>
    </header>
  );
}
