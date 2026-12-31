import { faStopCircle } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import axios from "axios";
import React, { Component, use } from "react";
import Alert from "react-bootstrap/Alert";
import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import Spinner from "react-bootstrap/Spinner";
import { Logs } from "../components/Logs";
import { PageHeader } from "../components/PageHeader";
import { useNavigate, useLocation, useParams } from "react-router";
import { formatDuration, sizeDisplayName } from "../utils/formatutils";
import { redirect } from "../utils/uiutil";
import { cancelTask } from "../utils/taskutil";
import { UIPreferencesContext } from "../contexts/UIPreferencesContext";
import PropTypes from "prop-types";

class TaskInternal extends Component {
  constructor() {
    super();
    this.state = {
      items: [],
      isLoading: true,
      error: null,
      showLog: false,
      wrapLogLines: false,
    };

    this.taskID = this.taskID.bind(this);
    this.fetchTask = this.fetchTask.bind(this);

    // poll frequently, we will stop as soon as the task ends.
    this.interval = window.setInterval(() => this.fetchTask(), 500);
  }

  componentDidMount() {
    this.fetchTask();
  }

  componentWillUnmount() {
    if (this.interval) {
      window.clearInterval(this.interval);
    }
  }

  taskID(props) {
    return props.taskID || props.params.tid;
  }

  fetchTask() {
    axios
      .get("/api/v1/tasks/" + this.taskID(this.props))
      .then((result) => {
        this.setState({
          task: result.data,
          isLoading: false,
        });

        if (result.data.endTime) {
          window.clearInterval(this.interval);
          this.interval = null;
        }
      })
      .catch((error) => {
        redirect(error);
        this.setState({
          error,
          isLoading: false,
        });
      });
  }

  componentDidUpdate(prevProps) {
    if (this.taskID(prevProps) !== this.taskID(this.props)) {
      this.fetchTask();
    }
  }

  summaryControl(task) {
    const dur = formatDuration(task.startTime, task.endTime, true);
    let statusLabel = "Running";
    let statusVariant = "primary";
    let detail = task.progressInfo;
    let isActive = true;

    switch (task.status) {
      case "SUCCESS":
        statusLabel = "Succeeded";
        statusVariant = "success";
        detail = "Task completed successfully.";
        isActive = false;
        break;

      case "FAILED":
        statusLabel = "Failed";
        statusVariant = "danger";
        detail = (
          <Alert variant="danger" className="task-detail-alert">
            <b>Error:</b> {task.errorMessage}.
          </Alert>
        );
        isActive = false;
        break;

      case "CANCELED":
        statusLabel = "Canceled";
        statusVariant = "warning";
        detail = "Task canceled.";
        isActive = false;
        break;

      case "CANCELING":
        statusLabel = "Canceling";
        statusVariant = "warning";
        break;

      default:
        break;
    }

    return (
      <section className="task-overview card" aria-label="Task status and duration">
        <div className="task-overview-grid">
          <div className="task-overview-item">
            <span className="task-overview-label">Status</span>
            <div className={`task-status-value task-status-${statusVariant}`}>
              {isActive && <Spinner animation="border" size="sm" aria-hidden="true" />}
              <strong>{statusLabel}</strong>
            </div>
          </div>
          <div className="task-overview-item">
            <span className="task-overview-label">Duration</span>
            <strong className="task-duration-value">{dur || "—"}</strong>
          </div>
        </div>
        {detail && <div className="task-progress-detail">{detail}</div>}
      </section>
    );
  }

  valueThreshold() {
    if (this.props.showZeroCounters) {
      return -1;
    }

    return 0;
  }

  counterBadge(label, c) {
    const value = c?.value ?? 0;
    let formatted = value.toLocaleString();
    if (c?.units === "bytes") {
      formatted = sizeDisplayName(value);
    }

    return (
      <div className="task-counter" key={label}>
        <span>{label}</span>
        <strong>{formatted}</strong>
      </div>
    );
  }

  counterGroup(label) {
    const normalizedLabel = label.toLowerCase();
    if (normalizedLabel.includes("hash")) {
      return "Hashed";
    }

    if (normalizedLabel.includes("process")) {
      return "Processed";
    }

    return "Other";
  }

  counterLevelToSortOrder(l) {
    switch (l) {
      case "error":
        return 30;
      case "notice":
        return 10;
      case "warning":
        return 5;
      default:
        return 0;
    }
  }

  counterGroups(counters) {
    let keys = Object.keys(counters);
    const groups = {
      Hashed: [],
      Processed: [],
      Other: [],
    };

    // sort keys by their level and the name alphabetically.
    keys.sort((a, b) => {
      const levelA = counters[a]?.level ?? "";
      const levelB = counters[b]?.level ?? "";
      if (levelA !== levelB) {
        return this.counterLevelToSortOrder(levelB) - this.counterLevelToSortOrder(levelA);
      }

      if (a < b) {
        return -1;
      }

      if (a > b) {
        return 1;
      }

      return 0;
    });

    keys.forEach((key) => {
      const value = counters[key]?.value ?? 0;
      if (value > this.valueThreshold()) {
        groups[this.counterGroup(key)].push(this.counterBadge(key, counters[key]));
      }
    });

    const hasVisibleCounters = Object.values(groups).some((group) => group.length > 0);
    const renderGroup = (groupName) => {
      if (groups[groupName].length === 0) {
        return null;
      }

      return (
        <section className="task-counter-group" key={groupName}>
          <h3>{groupName}</h3>
          <div className="task-counter-list">{groups[groupName]}</div>
        </section>
      );
    };

    return (
      <div className="task-counter-groups">
        <div className="task-counter-primary-groups">
          {renderGroup("Hashed")}
          {renderGroup("Processed")}
        </div>
        {groups.Other.length > 0 && <div className="task-counter-other">{renderGroup("Other")}</div>}
        {!hasVisibleCounters && <p className="task-counters-empty">No counters to display.</p>}
      </div>
    );
  }

  render() {
    const { task, isLoading, error } = this.state;
    if (error) {
      return <p>{error.message}</p>;
    }

    if (isLoading) {
      return <p>Loading ...</p>;
    }

    return (
      <div className="task-detail">
        {this.props.navigate && (
          <PageHeader
            eyebrow="Task details"
            title={`${task.kind}: ${task.description}`}
            backButton
            actions={
              task.status === "RUNNING" ? (
                <Button size="sm" variant="danger" onClick={() => cancelTask(task.id)}>
                  <FontAwesomeIcon icon={faStopCircle} /> Stop Task
                </Button>
              ) : null
            }
          />
        )}
        {this.summaryControl(task)}
        {task.counters && (
          <section className="task-counters card">
            <div className="task-section-heading">
              <h2>Activity counters</h2>
            </div>
            <div className="task-section-body">{this.counterGroups(task.counters)}</div>
          </section>
        )}
        <section className="task-timestamps" aria-label="Task timestamps">
          <div className="task-timestamp">
            <span className="task-overview-label">Started</span>
            <strong>{new Date(task.startTime).toLocaleString()}</strong>
          </div>
          <div className="task-timestamp">
            <span className="task-overview-label">Finished</span>
            <strong>{task.endTime ? new Date(task.endTime).toLocaleString() : "Not finished"}</strong>
          </div>
        </section>
        <section className="task-logs">
          <div className="task-section-heading">
            <h2>Logs</h2>
            <Form.Check
              className="task-log-wrap-control"
              type="switch"
              id="task-log-wrap-lines"
              label="Wrap log lines"
              checked={this.state.wrapLogLines}
              onChange={(event) => this.setState({ wrapLogLines: event.target.checked })}
            />
          </div>
          <div className="task-section-body task-logs-body">
            <Logs taskID={this.taskID(this.props)} wrapLines={this.state.wrapLogLines} />
          </div>
        </section>
      </div>
    );
  }
}

TaskInternal.propTypes = {
  navigate: PropTypes.func,
  params: PropTypes.object,
  location: PropTypes.object,
  taskID: PropTypes.string,
  showZeroCounters: PropTypes.bool,
};

export function Task(props) {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  use(UIPreferencesContext);

  return <TaskInternal navigate={navigate} location={location} params={params} {...props} />;
}
