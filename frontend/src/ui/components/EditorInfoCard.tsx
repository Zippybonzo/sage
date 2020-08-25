import React = require("react");
import {Card, CardContent, Typography} from "@material-ui/core";

export interface EditorInfo {
    username : string;
    populated : boolean;

    rights? : string[];

    editCount? : number;
}

export default class EditorInfoCard extends React.Component<
    {editor : string | EditorInfo}, { editor : EditorInfo }
> {

    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
    constructor(props : {editor : string | EditorInfo}, state : { editor : EditorInfo }) {
        super(props, state);

        // Basically always assures that `editor` is an EditorInfo object.
        this.state = {
            editor : typeof this.props.editor === "object" ?
                (this.props.editor.populated ? this.props.editor : {
                    username : this.props.editor.username,
                    populated : false
                }) :
                { username : this.props.editor, populated: false}
        };

        // TODO: Make request to get user info here. After request, `setState()`.
    }

    render() : JSX.Element {
        const editor = this.state.editor;

        return <Card
            id={`editorinfo-${editor.username}`}
            className={
                "rw-popup-editorinfo" + (
                    editor.populated ? "" : " rw-popup-editorinfo-unpopulated"
                )
            }>
            {
                editor.populated ? <CardContent>
                    <Typography
                        className={"rw-popup-editorinfo-editcount"}
                        variant={"caption"}
                        component={"p"}
                        gutterBottom>
                        {editor.editCount.toLocaleString()} {Math.abs(editor.editCount) === 1 ? "edit" : "edits"}
                    </Typography>
                    <Typography variant={"h5"} component={"p"}>
                        {editor.username}
                    </Typography>
                </CardContent> : <CardContent>Loading...</CardContent>
            }
        </Card>;
    }

}