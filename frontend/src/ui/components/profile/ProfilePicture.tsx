/*
Contains the list of available profile pictures and a generator for one
*/
import { Avatar } from "@mui/material";
import { amber, blue, blueGrey, deepOrange, deepPurple, green, grey, indigo, lightGreen, lime, orange, pink, red } from "@mui/material/colors";
import * as React from "react";
import { ProfilePictures } from "../../../../../common/src/profilePictures";
import { SHAPES } from "../Shape";

export { ProfilePictures };

// For no profile picture, a list of first letters and their corresponding colours
const ProfileColours: Record<string, string> =({
    A: indigo[500],
    B: blue[500],
    C: deepOrange[500],
    D: pink[500],
    E: deepPurple[500],
    F: lime[500],
    G: green[500],
    H: lightGreen[500],
    I: amber[500],
    J: orange[500],
    K: red[500],
    L: grey[500],
    M: blueGrey[500],
    N: indigo[500],
    O: blue[500],
    P: deepOrange[500],
    Q: pink[500],
    R: deepPurple[500],
    S: lime[500],
    T: green[500],
    U: lightGreen[500],
    V: amber[500],
    W: orange[500],
    X: red[500],
    Y: grey[500],
    Z: blueGrey[500],
    other: grey[500]
});

// Finally, the profile picture element

interface ProfilePictureProps {
    username: string;
    profilePicture?: string;
    size: number;
}

export default function ProfilePicture(props: ProfilePictureProps): JSX.Element {
    const { username, size } = props;
    const profilePicture = ProfilePictures.includes(props.profilePicture) && props.profilePicture;
    const initial = username.replace(/^[^:]+:/, "").charAt(0).toUpperCase(); // Without "WMF:"
    const profileColour = ProfileColours[initial] || ProfileColours.other;

    return <Avatar
        alt={username}
        sx={{
            bgcolor: profileColour,
            height: size,
            width: size,
            ...(size >= 64 && { borderRadius: 0, clipPath: SHAPES.cookie9, fontSize: size * 0.45, transition: "clip-path 450ms cubic-bezier(0.42, 1.67, 0.21, 0.9)", "&:hover": { clipPath: SHAPES.cookie12 } })
        }}
        src={profilePicture ? `/images/profilePictures/${profilePicture}.jpg` : undefined}
    >
        {!profilePicture && initial}
    </Avatar>;
}