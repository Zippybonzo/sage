// The profile editor element
import { Box, Container, Grid, Paper, Typography } from "@mui/material";
import * as React from "react";
import { ProfileEntry } from "../../../../../backend/src/db/dbcollections/profile";
import { UserEntry } from "../../../../../backend/src/db/dbcollections/user";
import ProfilePicture from "./ProfilePicture";

interface ProfileEditorProps {
    user: UserEntry,
    profile: ProfileEntry,
    onSave: (profile: ProfileEntry) => void
}

export default function ProfileEditor(props: ProfileEditorProps): JSX.Element {
    const [profile, setProfile] = React.useState(props.profile);

    return (
        <Paper>
            <Box sx={ {
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "1rem",
                width: "100%"
            }}>
                <Grid container>
                    <Grid item xs={1}>
                        <Container>
                            <ProfilePicture
                                profilePicture={ profile.profile ? profile.profile.profilePicture : undefined }
                                username={props.user.username.split(":")[1]}
                                size={90}
                            />
                        </Container>
                    </Grid>
                    <Grid item xs={11}>
                        <Typography variant="h6">
                            {props.user.username}
                        </Typography>
                    </Grid>
                </Grid>
            </Box>
        </Paper>
    );
}