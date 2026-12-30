import axios from "axios";
import React, { Component } from "react";
import Table from "react-bootstrap/Table";
import { redirect } from "../utils/uiutil";
import PropTypes from "prop-types";

export class Logs extends Component {
  constructor() {
    super();
    this.state = {
      items: [],
      isLoading: true,
      error: null,
    };

    this.fetchLog = this.fetchLog.bind(this);
    this.interval = window.setInterval(this.fetchLog, 3000);
    this.logsTableRef = React.createRef();
    this.messagesEndRef = React.createRef();
    this.updateAvailableHeight = this.updateAvailableHeight.bind(this);
    this.scrollToBottom = this.scrollToBottom.bind(this);
  }

  componentDidMount() {
    window.addEventListener("resize", this.updateAvailableHeight);
    window.visualViewport?.addEventListener("resize", this.updateAvailableHeight);
    this.fetchLog();
    this.scrollToBottom();
  }

  componentDidUpdate() {
    this.updateAvailableHeight();
  }

  componentWillUnmount() {
    window.removeEventListener("resize", this.updateAvailableHeight);
    window.visualViewport?.removeEventListener("resize", this.updateAvailableHeight);
    window.clearInterval(this.interval);
  }

  lastMessage(l) {
    if (!l || !l.length) {
      return "";
    }

    return l[l.length - 1].msg;
  }

  fetchLog() {
    axios
      .get("/api/v1/tasks/" + this.props.taskID + "/logs")
      .then((result) => {
        let oldLogs = this.state.logs;
        this.setState({
          logs: result.data.logs,
          isLoading: false,
        });

        if (this.lastMessage(oldLogs) !== this.lastMessage(result.data.logs)) {
          this.scrollToBottom();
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

  fullLogTime(x) {
    return new Date(x * 1000).toLocaleString();
  }

  formatLogTime(x) {
    const d = new Date(x * 1000);
    let result = "";

    result += ("0" + d.getHours()).substr(-2);
    result += ":";
    result += ("0" + d.getMinutes()).substr(-2);
    result += ":";
    result += ("0" + d.getSeconds()).substr(-2);
    result += ".";
    result += ("00" + d.getMilliseconds()).substr(-3);

    return result;
  }

  formatLogParams(entry) {
    // if there are any properties other than `msg, ts, level, mod` output them as JSON.

    // oxlint-disable-next-line no-unused-vars
    let { msg, ts, level, mod, ...parametersOnly } = entry;

    const p = JSON.stringify(parametersOnly);
    if (p !== "{}") {
      return <code>{p}</code>;
    }

    return "";
  }

  updateAvailableHeight() {
    const logsTable = this.logsTableRef.current;
    if (!logsTable) {
      return;
    }

    logsTable.style.height = "auto";
    const contentHeight = logsTable.scrollHeight;
    const viewport = window.visualViewport;
    const viewportBottomEdge = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
    const footer = document.getElementById("appVersion");
    const footerBounds = footer?.getBoundingClientRect();
    const viewportBottom = footerBounds?.height
      ? Math.min(viewportBottomEdge - footerBounds.height, footerBounds.top)
      : viewportBottomEdge;
    const appMain = logsTable.closest(".app-main");
    const bottomPadding = appMain ? Number.parseFloat(window.getComputedStyle(appMain).paddingBottom) : 16;
    const availableHeight = viewportBottom - logsTable.getBoundingClientRect().top - bottomPadding;

    logsTable.style.height = contentHeight > availableHeight ? `${Math.max(0, availableHeight)}px` : "";
  }

  scrollToBottom() {
    const c = this.messagesEndRef.current;
    if (c) {
      c.scrollIntoView({ behavior: "smooth" });
    }
  }

  render() {
    const { logs, isLoading, error } = this.state;
    if (error) {
      return <p>{error.message}</p>;
    }
    if (isLoading) {
      return <p>Loading ...</p>;
    }

    if (logs) {
      return (
        <div className="logs-table" ref={this.logsTableRef}>
          <Table size="sm" bordered hover>
            <tbody>
              {logs.map((v) => (
                <tr key={v.ts + "-" + v.msg} className={"loglevel-" + v.level}>
                  <td className="elide" title={this.fullLogTime(v.ts)}>
                    {this.formatLogTime(v.ts)} {v.msg} {this.formatLogParams(v)}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
          <div ref={this.messagesEndRef} />
        </div>
      );
    }

    return null;
  }
}

Logs.propTypes = {
  taskID: PropTypes.string.isRequired,
};
