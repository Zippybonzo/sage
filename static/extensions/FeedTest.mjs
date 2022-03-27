/*
Teyora Default Feed Extension
(c) 2020-2022 Teyora, Ed6767, RedWarn Team
*/

// Add Teyora extension framework
import FeedExtension from './tef/FeedExtension.mjs';
export default class TeyoraFeedExtension extends FeedExtension {
    stream = null;

    async init() {
        const { TeyoraUI } = this;
        
        // Connect to stream
        this.stream = new EventSource("https://stream.wikimedia.org/v2/stream/mediawiki.revision-create");
        this.stream.onmessage = this.onmessage;
        this.stream.onerror = ()=>this.ExtensionFail("Error connecting to stream");
        this.stream.onopen = ()=>{
            this.TeyoraUI.showSnackbar("Connected to stream", {
                variant: "success"
            });
        };

        

        const name = TeyoraUI.getUserRef();

        return; // All done
    }

    async onmessage(event) {
        const data = JSON.parse(event.data);
        console.log(data.database);

    }
}