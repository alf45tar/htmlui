import axios from "axios";
import React, { Component } from "react";
import { EmailNotificationMethod } from "./EmailNotificationMethod";
import { PushoverNotificationMethod } from "./PushoverNotificationMethod";
import { WebHookNotificationMethod } from "./WebHookNotificationMethod";

import Badge from "react-bootstrap/Badge";
import Button from "react-bootstrap/Button";
import Col from "react-bootstrap/Col";
import Dropdown from "react-bootstrap/Dropdown";
import Form from "react-bootstrap/Form";
import Row from "react-bootstrap/Row";
import { handleChange, stateProperty, valueToNumber } from "../../forms";
import { RequiredField } from "../../forms/RequiredField";

const notificationMethods = {
  email: { displayName: "E-mail", editor: EmailNotificationMethod },
  pushover: { displayName: "Pushover", editor: PushoverNotificationMethod },
  webhook: { displayName: "Webhook", editor: WebHookNotificationMethod },
};

const severityOptions = [
  { value: -100, label: "Verbose" },
  { value: -10, label: "Success" },
  { value: 0, label: "Report" },
  { value: 10, label: "Warning" },
  { value: 20, label: "Error" },
];

function severityName(severity) {
  let opt = severityOptions.find((o) => o.value === severity);
  return opt ? opt.label : "Unknown";
}

export class NotificationEditor extends Component {
  constructor() {
    super();

    this.state = {
      notificationProfiles: [],
    };

    this.sendTestNotification = this.sendTestNotification.bind(this);
    this.optionsEditor = React.createRef();
    this.handleChange = handleChange.bind(this);
    this.saveNewProfile = this.saveNewProfile.bind(this);
    this.updateProfile = this.updateProfile.bind(this);
    this.deleteProfile = this.deleteProfile.bind(this);
    this.duplicateProfile = this.duplicateProfile.bind(this);
    this.fetchNotificationProfiles = this.fetchNotificationProfiles.bind(this);
  }

  setEditedProfile(profile, isNew) {
    this.setState({ editedProfile: profile, isNewProfile: isNew });
  }

  duplicateProfile(profile) {
    let newProfile = { ...profile };
    newProfile.profile = this.newProfileName(profile.method.type);
    this.setEditedProfile(newProfile, true);
  }

  editedConfig() {
    const ed = this.optionsEditor.current;
    if (!ed) {
      return null;
    }

    if (!ed.validate()) {
      alert("Invalid configuration, please correct the form fields");
      return null;
    }

    let cfg = { ...this.state.editedProfile };
    cfg.method.config = ed.state;
    return cfg;
  }

  saveNewProfile() {
    let cfg = this.editedConfig();
    if (!cfg) {
      return;
    }

    if (this.state.isNewProfile) {
      axios
        .post("/api/v1/notificationProfiles", cfg)
        .then((_result) => {
          this.setEditedProfile(null, false);
          this.fetchNotificationProfiles();
        })
        .catch((error) => {
          if (error.response.data.error) {
            alert("Error adding notification profile: " + error.response.data.error);
          }
        });
    }
  }

  updateProfile() {
    let cfg = this.editedConfig();
    if (!cfg) {
      return;
    }

    axios
      .post("/api/v1/notificationProfiles", cfg)
      .then((_result) => {
        this.setEditedProfile(null, false);
        this.fetchNotificationProfiles();
      })
      .catch((error) => {
        if (error.response.data.error) {
          alert("Error adding notification profile: " + error.response.data.error);
        }
      });
  }

  sendTestNotification(cfg) {
    if (this.state.editedProfile) {
      cfg = this.editedConfig();
      if (!cfg) {
        return;
      }
    }

    axios
      .post("/api/v1/testNotificationProfile", cfg)
      .then((_result) => {
        alert("Notification sent, please make sure you have received it.");
      })
      .catch((error) => {
        if (error.response.data.error) {
          alert("Error sending notification: " + error.response.data.error);
        }
      });
  }

  deleteProfile(profileName) {
    if (!window.confirm("Are you sure you want to delete the profile: " + profileName + "?")) {
      return;
    }

    axios
      .delete("/api/v1/notificationProfiles/" + profileName)
      .then((_result) => {
        this.fetchNotificationProfiles();
      })
      .catch((error) => {
        if (error.response.data.error) {
          alert("Error deleting: " + error.response.data.error);
        }
      });
  }

  fetchNotificationProfiles() {
    axios
      .get("/api/v1/notificationProfiles")
      .then((result) => {
        this.setState({
          notificationProfiles: result.data || [],
        });
      })
      .catch((_error) => {});
  }

  componentDidMount() {
    this.fetchNotificationProfiles();
  }

  candidateProfileName(type, index) {
    return type + "-" + index;
  }

  newProfileName(type) {
    let i = 1;

    while (true) {
      const name = this.candidateProfileName(type, i);

      if (!this.state.notificationProfiles.find((p) => name === p.profile)) {
        return name;
      }

      i++;
    }
  }

  renderEditor(SelectedEditor) {
    return (
      <>
        <Row>
          <h4>{this.state.isNewProfile ? "New Notification Profile" : "Edit Notification Profile"}</h4>
        </Row>
        <Row className="notification-profile-fields">
          {RequiredField(
            this,
            "Profile Name",
            "editedProfile.profile",
            {
              placeholder: "Enter profile name",
              readOnly: !this.state.isNewProfile,
            },
            "Unique name for this notification profile",
          )}
          <Form.Group as={Col}>
            <Form.Label className="required">Minimum Severity</Form.Label>
            <Form.Select
              size="sm"
              name="editedProfile.minSeverity"
              onChange={(e) => this.handleChange(e, valueToNumber)}
              value={stateProperty(this, "editedProfile.minSeverity")}
            >
              {severityOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Form.Select>
            <Form.Text className="text-muted">Minimum severity required to use this notification profile</Form.Text>
          </Form.Group>
        </Row>
        <SelectedEditor ref={this.optionsEditor} initial={this.state.editedProfile.method.config} />
        <Row>
          <Col>
            <hr />
            <div className="notification-actions">
              {this.state.isNewProfile ? (
                <Button size="sm" onClick={() => this.saveNewProfile()}>
                  Create Profile
                </Button>
              ) : (
                <Button size="sm" onClick={() => this.updateProfile()}>
                  Update Profile
                </Button>
              )}
              <Button size="sm" variant="secondary" onClick={() => this.sendTestNotification(null)}>
                Send Test Notification
              </Button>
              <Button size="sm" variant="danger" onClick={() => this.setEditedProfile(null, false)}>
                Cancel
              </Button>
            </div>
          </Col>
        </Row>
      </>
    );
  }

  renderList() {
    const profiles = this.state.notificationProfiles || [];

    return (
      <div className="notification-profile-manager">
        <div className="notification-profile-list-header">
          <div>
            <h2>Notification profiles</h2>
            <p>Manage where and when Kopia sends notifications.</p>
          </div>
          <Dropdown>
            <Dropdown.Toggle size="sm" variant="primary" id="newProfileButton">
              Create New Profile
            </Dropdown.Toggle>
            <Dropdown.Menu>
              {Object.keys(notificationMethods).map((k) => (
                <Dropdown.Item
                  key={k}
                  onClick={() =>
                    this.setEditedProfile(
                      {
                        profile: this.newProfileName(k),
                        method: { type: k, config: {} },
                        minSeverity: 0,
                      },
                      true,
                    )
                  }
                >
                  {notificationMethods[k].displayName}
                </Dropdown.Item>
              ))}
            </Dropdown.Menu>
          </Dropdown>
        </div>
        {profiles.length > 0 ? (
          <div className="notification-profile-list">
            {profiles.map((p) => (
              <article className="notification-profile-card card" key={p.profile}>
                <div className="notification-profile-details">
                  <div className="notification-profile-field">
                    <span className="notification-profile-label">Profile</span>
                    <strong>{p.profile}</strong>
                  </div>
                  <div className="notification-profile-field">
                    <span className="notification-profile-label">Method</span>
                    <span>{notificationMethods[p.method.type].displayName}</span>
                  </div>
                  <div className="notification-profile-field">
                    <span className="notification-profile-label">Minimum Severity</span>
                    <span>{severityName(p.minSeverity)}</span>
                  </div>
                </div>
                <div
                  className="notification-actions notification-profile-actions"
                  role="group"
                  aria-label={`Actions for ${p.profile}`}
                >
                  <Button size="sm" variant="primary" onClick={() => this.setEditedProfile(p, false)}>
                    Edit
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => this.duplicateProfile(p)}>
                    Duplicate
                  </Button>
                  <Button size="sm" variant="light" onClick={() => this.sendTestNotification(p)}>
                    Send Test Notification
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => this.deleteProfile(p.profile)}>
                    Delete
                  </Button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="notification-empty-state">
            <Badge bg="warning" text="dark">
              Important
            </Badge>
            <div>
              <strong>You don&apos;t have any notification profiles defined.</strong>
              <p>Click Create New Profile to add a destination for notifications from Kopia.</p>
            </div>
          </div>
        )}
      </div>
    );
  }

  render() {
    if (this.state.editedProfile) {
      return this.renderEditor(notificationMethods[this.state.editedProfile.method.type].editor);
    }

    return this.renderList();
  }
}
