// This is for moderating use of Teyora, not MediaWiki.
import { Container, Grid, Paper, Typography } from "@mui/material";
import * as React from "react";
import { withTranslation } from "react-i18next";
import Teyora, { ITYWindowProps } from "../../App";

class AdminHome extends React.Component<ITYWindowProps> {
    render() {
        if (!Teyora.TY.CurrentUser.isAdmin) throw new Error("You do not have permission to access this page.");

        const { t } = this.props; // These are filled in by the withTranslation() decorator.
        return (
            <Grid
                container
                spacing={0}
                direction="column"
                alignItems="center"
                justifyContent="center"
                style={{ minHeight: "100vh" }}
            >

                <Grid item xs={3}>
                    <Paper sx={{width: "80vw"}}>
                        <Container sx={{paddingTop: "2vh", paddingBottom: "2vh"}}>
                            <Typography variant="h5">
                                {t("ui:admin.title")}
                            </Typography>
                            <Typography variant="h6">
                                {t("ui:admin.subtitle")}
                            </Typography>
                        </Container>
                    </Paper>
                </Grid>   
   
            </Grid> 
        );
    }
}
export default withTranslation()(AdminHome);