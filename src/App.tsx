import * as React from "react";
import * as ReactDOM from "react-dom";

class RedWarn { 
    
    render() {
        // Planned actions:
        // 1. Load/generate user settings
        // 2. Download required cached materials
        // 3. Setup interface
        // 4. Render!
        //
        // Loading screen will be removed after render (see below).
        return <p style={{"textAlign": "center"}}>Nothing yet.</p>;
    }
    
}

(async () => {
    const App = new RedWarn();
    ReactDOM.render(App.render(), document.getElementById("main"));
    
    await new Promise((r) => { setTimeout(r, 1000 )});
    
    document.getElementById("loading").addEventListener("transitionend", function () {
        this.parentElement.removeChild(this);
    });
    document.getElementById("loading").classList.remove("active");
})();