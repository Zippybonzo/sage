// The profile editor element
import { Box, Container, Dialog, DialogContent, DialogTitle, Grid, IconButton, Paper, Stack, Tooltip, Typography } from "@mui/material";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { ProfileEntry } from "../../../../../backend/src/db/dbcollections/profile";
import { UserEntry } from "../../../../../backend/src/db/dbcollections/user";
import ProfilePicture, {ProfilePictures} from "./ProfilePicture";
import UserChips from "./UserChips";
import { Close } from "@mui/icons-material";
import ClickToChangeText from "../ClickToChangeText";
import Username from "./Username";

interface ProfilePictureSelectorProps {
    open: boolean;
    onClose: () => void;
    onSelect: (SelectedPicture: string) => void;
}

export function ProfilePictureSelector(props: ProfilePictureSelectorProps): JSX.Element {
    const { t } = useTranslation();
    const { open, onClose, onSelect } = props;
    return (
        <Dialog open={open} onClose={onClose}>
            <DialogTitle>{t("ui:ProfileEditor.profilePictureSelector.title")}</DialogTitle>
            <DialogContent>
                <Grid container>
                    {ProfilePictures.map((picture, index) => (
                        <Grid item xs={2} key={index}>
                            <IconButton onClick={()=>{
                                onSelect(picture);
                            }}>
                                <ProfilePicture
                                    profilePicture={ picture }
                                    username={ "Selector" } // this isn't seen, but it's required
                                    size={64}
                                />
                            </IconButton>
                        </Grid>
                    ))}
                </Grid>
            </DialogContent>
        </Dialog>
    );
}

interface ProfileEditorProps {
    user: UserEntry,
    profile: ProfileEntry,
    onSave: (profile: ProfileEntry) => void
}

export default function ProfileEditor(props: ProfileEditorProps): JSX.Element {
    // If no profile is provided, create a new one (needs typing)
    if (props.profile.profile == null) props.profile.profile = {};

    const { t } = useTranslation();
    const [profile, setProfile] = React.useState(props.profile);
    const [PfpSelectOpen, setPfpSelectOpen] = React.useState(false);


    // Finally, return the selector
    return (
        // Wrapper
        <Paper>
            {/* Profile picture selector */}
            <ProfilePictureSelector
                open={PfpSelectOpen}
                onSelect={(SelectedPicture: string) => {
                    profile.profile.profilePicture = SelectedPicture;
                    setPfpSelectOpen(false);
                    setProfile(profile);
                }}
                onClose={() => {
                    setPfpSelectOpen(false);
                }}
            />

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
                            <IconButton onClick={()=>{
                                setPfpSelectOpen(true);
                            }}>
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
                        {/* Nick name */}
                        <ClickToChangeText
                            title={t("ui:ProfileEditor.nickname")}
                            text={profile.profile.nickname || props.user.username.split(":")[1]}
                            onChange={(newText: string) => {
                                // eslint-disable-next-line prefer-const
                                let newP = profile;
                                newP.profile.nickname = newText;
                                setProfile(newP);
                            }}
                            characterLimit={40} // Based on Wiki usernames, data validated server side
                        >
                            <Username username={props.user.username.split(":")[1]} profile={profile} />
                        </ClickToChangeText>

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