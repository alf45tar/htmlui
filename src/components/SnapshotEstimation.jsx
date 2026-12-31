import { faChevronCircleDown, faChevronCircleUp, faStopCircle } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import axios from "axios";
import React, { Component, use } from "react";
import Button from "react-bootstrap/Button";
import Spinner from "react-bootstrap/esm/Spinner";
import { Logs } from "./Logs";
import { formatCount, sizeDisplayName } from "../utils/formatutils";
import { redirect } from "../utils/uiutil";
import { cancelTask } from "../utils/taskutil";
import { UIPreferencesContext } from "../contexts/UIPreferencesContext";
import { useNavigate, useLocation, useParams } from "react-router";

export class SnapshotEstimationInternal extends Component {
  constructor() {
    super();
    this.state = {
      isLoading: true,
      error: null,
      showLog: false,
    };

    this.taskID = this.taskID.bind(this);
    this.fetchTask = this.fetchTask.bind(this);

    // poll frequently, we will stop as soon as the task ends.
    this.interval = window.setInterval(() => this.fetchTask(this.props), 500);
  }

  componentDidMount() {
    this.fetchTask(this.props);
  }

  componentWillUnmount() {
    if (this.interval) {
      window.clearInterval(this.interval);
    }
  }

  taskID(props) {
    return props.taskID || props.params.tid;
  }

  fetchTask(props) {
    axios
      .get("/api/v1/tasks/" + this.taskID(props))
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
    if (prevProps !== this.props) {
      this.fetchTask(this.props);
    }
  }

  taskStatusDescription(task) {
    if (task.status === "RUNNING") {
      return (
        <>
          <Spinner animation="border" variant="primary" size="sm" />
          <span>Estimating</span>
        </>
      );
    }

    if (task.status === "SUCCESS") {
      return "Total";
    }

    if (task.status === "CANCELED") {
      return "Canceled";
    }

    return task.status;
  }

  render() {
    const { task, isLoading, error } = this.state;
    const { bytesStringBase2 } = this.context;
    if (error) {
      return <p>{error.message}</p>;
    }

    if (isLoading) {
      return <p>Loading ...</p>;
    }

    const metrics = task.counters
      ? [
          {
            label: "Bytes",
            value: sizeDisplayName(task.counters["Bytes"]?.value, bytesStringBase2),
            detailLabel: "Excluded",
            detailValue: sizeDisplayName(task.counters["Excluded Bytes"]?.value, bytesStringBase2),
          },
          {
            label: "Files",
            value: formatCount(task.counters["Files"]?.value),
            detailLabel: "Excluded",
            detailValue: formatCount(task.counters["Excluded Files"]?.value),
          },
          {
            label: "Directories",
            value: formatCount(task.counters["Directories"]?.value),
            detailLabel: "Excluded",
            detailValue: formatCount(task.counters["Excluded Directories"]?.value),
          },
          {
            label: "Errors",
            value: formatCount(task.counters["Errors"]?.value),
            detailLabel: "Ignored",
            detailValue: formatCount(task.counters["Ignored Errors"]?.value),
          },
        ]
      : [];

    return (
      <section className="snapshot-estimate" aria-label="Snapshot estimate details">
        <div className="snapshot-estimate-header">
          <div className="snapshot-estimate-status">{this.taskStatusDescription(task)}</div>
          <div className="snapshot-estimate-actions">
            {task.status === "RUNNING" && (
              <Button size="sm" variant="light" onClick={() => cancelTask(task.id)}>
                <FontAwesomeIcon icon={faStopCircle} color="red" /> Cancel
              </Button>
            )}
            {this.state.showLog ? (
              <Button size="sm" variant="light" onClick={() => this.setState({ showLog: false })}>
                <FontAwesomeIcon icon={faChevronCircleUp} /> Hide Log
              </Button>
            ) : (
              <Button size="sm" variant="light" onClick={() => this.setState({ showLog: true })}>
                <FontAwesomeIcon icon={faChevronCircleDown} /> Show Log
              </Button>
            )}
          </div>
        </div>
        {task.counters && (
          <div className="snapshot-estimate-grid">
            {metrics.map((metric) => (
              <div className="snapshot-estimate-metric" key={metric.label}>
                <span className="snapshot-estimate-label">{metric.label}</span>
                <strong className="snapshot-estimate-value">{metric.value}</strong>
                <div className="snapshot-estimate-detail">
                  <span>{metric.detailLabel}</span>
                  <strong>{metric.detailValue}</strong>
                </div>
              </div>
            ))}
          </div>
        )}
        {this.state.showLog && (
          <div className="snapshot-estimate-log">
            <Logs taskID={this.taskID(this.props)} />
          </div>
        )}
      </section>
    );
  }
}

export function SnapshotEstimation(props) {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  use(UIPreferencesContext);

  return <SnapshotEstimationInternal navigate={navigate} location={location} params={params} {...props} />;
}
