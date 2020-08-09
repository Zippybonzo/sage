import * as React from "react";
import {RedWarnLogo} from "../../Resources";

/**
 * An image element containing the RedWarn wordmark.
 **/
export default class RWLogo extends React.Component {

    render() : JSX.Element {
        return <img className={"rw-logo"} src={RedWarnLogo} alt={"RedWarn logo"}/>;
    }

}