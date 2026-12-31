import { use } from "react";
import Col from "react-bootstrap/Col";
import Container from "react-bootstrap/Container";
import Form from "react-bootstrap/Form";
import Nav from "react-bootstrap/Nav";
import Row from "react-bootstrap/Row";
import Tab from "react-bootstrap/Tab";
import { NotificationEditor } from "../components/notifications/NotificationEditor";
import { PageHeader } from "../components/PageHeader";
import { UIPreferencesContext } from "../contexts/UIPreferencesContext";

/**
 * Class that exports preferences
 */
export function Preferences() {
  const { theme, bytesStringBase2, fontSize, setByteStringBase, setTheme, setFontSize } = use(UIPreferencesContext);

  return (
    <div className="preferences-page">
      <PageHeader eyebrow="Settings" title="Preferences" />
      <Tab.Container defaultActiveKey="appearance" id="preferences">
        <Row className="category-tabs-layout preferences-tabs-layout">
          <Col xs={12} md={4} lg={3} className="category-tabs-nav-column">
            <Nav variant="pills" className="category-tabs-nav" aria-label="Preference categories">
              <Nav.Item>
                <Nav.Link eventKey="appearance">Appearance</Nav.Link>
              </Nav.Item>
              <Nav.Item>
                <Nav.Link eventKey="notifications">Notifications</Nav.Link>
              </Nav.Item>
            </Nav>
          </Col>
          <Col xs={12} md={8} lg={9} className="category-tabs-content-column">
            <Tab.Content>
              <Tab.Pane eventKey="appearance">
                <Container fluid>
                  <div className="preferences-setting-header">
                    <div>
                      <h2>Appearance settings</h2>
                      <p>Customize how Kopia is displayed.</p>
                    </div>
                  </div>
                  <div className="preferences-setting-grid">
                    <Form.Group className="preferences-setting-card card" controlId="theme">
                      <div className="preferences-setting-copy">
                        <Form.Label className="required">Theme</Form.Label>
                        <Form.Text>Choose the interface color theme.</Form.Text>
                      </div>
                      <select
                        className="form-select form-select-sm"
                        title="Select theme"
                        id="themeSelector"
                        value={theme}
                        onChange={(e) => setTheme(e.target.value)}
                      >
                        <option value="light">light</option>
                        <option value="dark">dark</option>
                        <option value="pastel">pastel</option>
                        <option value="ocean">ocean</option>
                      </select>
                    </Form.Group>
                    <Form.Group className="preferences-setting-card card" controlId="appearance">
                      <div className="preferences-setting-copy">
                        <Form.Label className="required">Appearance</Form.Label>
                        <Form.Text>Adjust the interface text size.</Form.Text>
                      </div>
                      <select
                        className="form-select form-select-sm"
                        title="Select font size"
                        id="fontSizeInput"
                        value={fontSize}
                        onChange={(e) => setFontSize(e.target.value)}
                      >
                        <option value="fs-7">tiny</option>
                        <option value="fs-6">small</option>
                        <option value="fs-5">medium</option>
                        <option value="fs-4">large</option>
                      </select>
                    </Form.Group>
                    <Form.Group className="preferences-setting-card card" controlId="byteRepresentation">
                      <div className="preferences-setting-copy">
                        <Form.Label className="required">Byte representation</Form.Label>
                        <Form.Text>Choose how file sizes are displayed.</Form.Text>
                      </div>
                      <select
                        className="form-select form-select-sm"
                        title="Select byte representation"
                        id="bytesBaseInput"
                        value={bytesStringBase2}
                        onChange={(e) => setByteStringBase(e.target.value)}
                      >
                        <option value="true">Base-2 (KiB, MiB, GiB, TiB)</option>
                        <option value="false">Base-10 (KB, MB, GB, TB)</option>
                      </select>
                    </Form.Group>
                  </div>
                </Container>
              </Tab.Pane>
              <Tab.Pane eventKey="notifications">
                <div className="tab-content-fix">
                  <Container fluid>
                    <NotificationEditor />
                  </Container>
                </div>
              </Tab.Pane>
            </Tab.Content>
          </Col>
        </Row>
      </Tab.Container>
    </div>
  );
}
