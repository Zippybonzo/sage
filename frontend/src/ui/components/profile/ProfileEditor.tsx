// The profile editor element
import { Box, Container, Grid, IconButton, Paper, Tooltip, Typography } from "@mui/material";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { ProfileEntry } from "../../../../../backend/src/db/dbcollections/profile";
import { UserEntry } from "../../../../../backend/src/db/dbcollections/user";
import ProfilePicture from "./ProfilePicture";
import VerifiedIcon from "@mui/icons-material/Verified";
import UserChips from "./UserChips";

interface ProfileEditorProps {
    user: UserEntry,
    profile: ProfileEntry,
    onSave: (profile: ProfileEntry) => void
}

export default function ProfileEditor(props: ProfileEditorProps): JSX.Element {
    const { t } = useTranslation();
    const [profile, setProfile] = React.useState(props.profile);

    return (
        // Wrapper
        <Paper>
            {/* Top box (profile picture, name, tags, pronouns) */}
            <Box sx={ {
                padding: "1rem",
                width: "100%"
            }}>
                <Grid container spacing={1}>
                    {/* Profile picture container */}
                    <Grid item
                        xs={1}
                        sx={
                            {
                                justifyContent: "center",
                                alignItems: "center",
                                display: "flex"
                            }       
                        }
                    >   
                        {/* Actual Profile picture */}
                        <Tooltip title={t("ui:ProfileEditor.setProfilePicture")}>
                            <IconButton>
                                <ProfilePicture
                                    profilePicture={ profile.profile ? profile.profile.profilePicture : undefined }
                                    username={props.user.username.split(":")[1]}
                                    size={64}
                                />
                            </IconButton>
                        </Tooltip>
                    </Grid>

                    {/* Name, tags and pronouns */}
                    <Grid item xs={11}>
                        <Typography variant="h5">
                            {props.user.username.split(":")[1]}
                        </Typography>

                        <UserChips user={props.user} />

                        <Typography variant="body2">
                            they/them/he/him
                        </Typography>
                    </Grid>
                </Grid>
            </Box>
        </Paper>
    );
}