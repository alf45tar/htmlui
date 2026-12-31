import axios from "axios";
import React, { Component } from "react";
import Badge from "react-bootstrap/Badge";
import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import InputGroup from "react-bootstrap/InputGroup";
import Spinner from "react-bootstrap/Spinner";
import { handleChange } from "../forms";
import { SetupRepository } from "../components/SetupRepository";
import { PageHeader } from "../components/PageHeader";
import { CLIEquivalent } from "../components/CLIEquivalent";
import { cancelTask } from "../utils/taskutil";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck, faChevronCircleDown, faChevronCircleUp, faWindowClose } from "@fortawesome/free-solid-svg-icons";
import { Logs } from "../components/Logs";
import { AppContext } from "../contexts/AppContext";

export class Repository extends Component {
  constructor() {
    super();

    this.state = {
      status: {},
      isLoading: true,
      error: null,
      provider: "",
      description: "",
    };

    this.mounted = false;
    this.disconnect = this.disconnect.bind(this);
    this.updateDescription = this.updateDescription.bind(this);
    this.handleChange = handleChange.bind(this);
    this.fetchStatus = this.fetchStatus.bind(this);
    this.fetchStatusWithoutSpinner = this.fetchStatusWithoutSpinner.bind(this);
  }

  componentDidMount() {
    this.mounted = true;
    this.fetchStatus(this.props);
  }

  componentWillUnmount() {
    this.mounted = false;
  }

  fetchStatus() {
    if (this.mounted) {
      this.setState({
        isLoading: true,
      });
    }

    this.fetchStatusWithoutSpinner();
  }

  fetchStatusWithoutSpinner() {
    axios
      .get("/api/v1/repo/status")
      .then((result) => {
        if (this.mounted) {
          this.setState({
            status: result.data,
            isLoading: false,
          });

          // Update the app context to reflect the successfully-loaded description.
          this.context.repositoryDescriptionUpdated(result.data.description);

          if (result.data.initTaskID) {
            window.setTimeout(() => {
              this.fetchStatusWithoutSpinner();
            }, 1000);
          }
        }
      })
      .catch((error) => {
        if (this.mounted) {
          this.setState({
            error,
            isLoading: false,
          });
        }
      });
  }

  disconnect() {
    this.setState({ isLoading: true });
    axios
      .post("/api/v1/repo/disconnect", {})
      .then((_result) => {
        this.context.repositoryUpdated(false);
      })
      .catch((error) =>
        this.setState({
          error,
          isLoading: false,
        }),
      );
  }

  updateDescription() {
    this.setState({
      isLoading: true,
    });

    axios
      .post("/api/v1/repo/description", {
        description: this.state.status.description,
      })
      .then((result) => {
        // Update the app context to reflect the successfully-saved description.
        this.context.repositoryDescriptionUpdated(result.data.description);

        this.setState({
          isLoading: false,
        });
      })
      .catch((_error) => {
        this.setState({
          isLoading: false,
        });
      });
  }

  render() {
    let { isLoading, error } = this.state;
    if (error) {
      return <p>{error.message}</p>;
    }

    if (isLoading) {
      return <Spinner animation="border" variant="primary" />;
    }

    if (this.state.status.initTaskID) {
      return (
        <>
          <PageHeader eyebrow="Settings" title="Repository" />
          <p>
            <Spinner animation="border" variant="primary" size="sm" />
            &nbsp;Initializing Repository...
          </p>
          {this.state.showLog ? (
            <>
              <Button size="sm" variant="light" onClick={() => this.setState({ showLog: false })}>
                <FontAwesomeIcon icon={faChevronCircleUp} /> Hide Log
              </Button>
              <Logs taskID={this.state.status.initTaskID} />
            </>
          ) : (
            <Button size="sm" variant="light" onClick={() => this.setState({ showLog: true })}>
              <FontAwesomeIcon icon={faChevronCircleDown} /> Show Log
            </Button>
          )}
          <hr />
          <Button
            size="sm"
            variant="danger"
            icon={faWindowClose}
            title="Cancel"
            onClick={() => cancelTask(this.state.status.initTaskID)}
          >
            Cancel Connection
          </Button>
        </>
      );
    }

    if (this.state.status.connected) {
      const repositoryDetails = this.state.status.apiServerURL
        ? [{ label: "Server URL", value: this.state.status.apiServerURL }]
        : [
            { label: "Config File", value: this.state.status.configFile },
            { label: "Provider", value: this.state.status.storage },
            { label: "Encryption Algorithm", value: this.state.status.encryption },
            { label: "Hash Algorithm", value: this.state.status.hash },
            { label: "Splitter Algorithm", value: this.state.status.splitter },
            { label: "Repository Format", value: this.state.status.formatVersion },
            {
              label: "Error Correction Overhead",
              value: this.state.status.eccOverheadPercent > 0 ? this.state.status.eccOverheadPercent + "%" : "Disabled",
            },
            { label: "Error Correction Algorithm", value: this.state.status.ecc || "-" },
            { label: "Internal Compression", value: this.state.status.supportsContentCompression ? "yes" : "no" },
          ];

      repositoryDetails.push({
        label: "Connected as",
        value: this.state.status.username + "@" + this.state.status.hostname,
      });

      return (
        <>
          <PageHeader
            eyebrow="Settings"
            title="Repository"
            actions={
              <span className="repository-connection-indicator" role="status">
                <FontAwesomeIcon icon={faCheck} aria-hidden="true" />
                <span>Connected To Repository</span>
              </span>
            }
          />
          <div className="repository-page-content">
            <section className="repository-section card">
              <div className="repository-section-heading">
                <div>
                  <h2>Description</h2>
                  <p>Manage the repository description and connection.</p>
                </div>
                {this.state.status.readonly && (
                  <Badge pill bg="warning" text="dark">
                    Repository is read-only
                  </Badge>
                )}
              </div>
              <div className="repository-section-body">
                <Form className="repository-description-form">
                  <Form.Group controlId="repository-description">
                    <InputGroup>
                      <Form.Control
                        aria-label="Repository Description"
                        autoFocus={true}
                        isInvalid={!this.state.status.description}
                        name="status.description"
                        value={this.state.status.description}
                        onChange={this.handleChange}
                        size="sm"
                      />
                      <Button data-testid="update-description" size="sm" onClick={this.updateDescription} type="button">
                        Update Description
                      </Button>
                      <Button
                        data-testid="disconnect"
                        size="sm"
                        variant="danger"
                        onClick={this.disconnect}
                        type="button"
                      >
                        Disconnect
                      </Button>
                    </InputGroup>
                    <Form.Control.Feedback type="invalid">Description Is Required</Form.Control.Feedback>
                  </Form.Group>
                </Form>
              </div>
            </section>
            <section className="repository-section card">
              <div className="repository-section-heading">
                <div>
                  <h2>Repository details</h2>
                  <p>Configuration and connection information.</p>
                </div>
              </div>
              <div className="repository-section-body">
                <div className="repository-details-grid">
                  {repositoryDetails.map((detail) => (
                    <div
                      className={`repository-detail-item${detail.label === "Config File" ? " repository-detail-config-file" : ""}`}
                      key={detail.label}
                    >
                      <span className="repository-detail-label">{detail.label}</span>
                      <strong>{detail.value}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </section>
            <div className="repository-cli">
              <CLIEquivalent command="repository status" />
            </div>
          </div>
        </>
      );
    }

    return (
      <>
        <PageHeader eyebrow="Settings" title="Repository" />
        <SetupRepository />
      </>
    );
  }
}

Repository.contextType = AppContext;
