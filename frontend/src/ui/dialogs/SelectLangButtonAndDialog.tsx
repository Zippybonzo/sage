import * as React from "react";
import DialogTitle from "@material-ui/core/DialogTitle";
import Dialog from "@material-ui/core/Dialog";
import {ITYWindowProps} from "../../App";
import Button from "@material-ui/core/Button";
import TranslateIcon from "@material-ui/icons/Translate";
import FavIcon from "@material-ui/icons/Favorite";
import { useTranslation, withTranslation } from "react-i18next";
import { languageList } from "../../i18n";
import { Avatar, List, ListItem, ListItemAvatar, ListItemText } from "@material-ui/core";
import TeyoraUI from "../TeyoraUI";
import { LocalisedButtons } from "../LocalisedButtons";

/**
 * The SelectLangButtonAndDialog is an important component that is used to switch languages.
 * You should use it sparingly to prevent confusion and duplication.
 **/

function LanguageSelectDialog(): JSX.Element {
    const { t, i18n } = useTranslation();
    const [open, setOpen] = React.useState(true);
    const lB = LocalisedButtons();
    
    const handleListItemClick = async (name: string, code: string) => {
        if (t("name") === name) return; // Don't change language if it's already the current one.
        
        // Confirm dialog example: Change lang a to lang b? (yes/no)
        const isChangingLang = await TeyoraUI.showAlertBox(t("selectorConfirm.title", {name}), t("selectorConfirm.message"), [
            lB.CANCEL,
            lB.OK
        ]);

        if (isChangingLang == lB.OK) {
            await i18n.changeLanguage(code);
            // window.location.reload();
        }
    };
  
    return (
        <Dialog onClose={()=>setOpen(false)} open={open}>
            <DialogTitle>{t("selector")}</DialogTitle>
            <List>
                {languageList.map((lang) => (
                    <ListItem button onClick={() => handleListItemClick(lang.name, lang.code)} key={lang.code}>
                        <ListItemAvatar>
                            <Avatar>
                                <TranslateIcon />
                            </Avatar>
                        </ListItemAvatar>
                        <ListItemText primary={lang.name} />
                    </ListItem>
                ))}

                {/* Help with translations list item */}
                <ListItem autoFocus button onClick={() => window.open(t("selectorHelpLink"))}>
                    <ListItemAvatar>
                        <Avatar>
                            <FavIcon />
                        </Avatar>
                    </ListItemAvatar>
                    <ListItemText primary={t("selectorHelpNote")} />
                </ListItem>
            </List>
        </Dialog>
    );
}

class SelectLangButttonAndDialog extends React.Component<ITYWindowProps> {

    /**
     * Renders the button that opens the window.
     **/
    render() : JSX.Element {
        const { t } = this.props; // These are filled in by the withTranslation() decorator.
        
        // Translate icon then language name.
        return (<div>
            <Button startIcon={<TranslateIcon />}>
                {t("name")}
            </Button>
            <LanguageSelectDialog />
        </div>);
    }
}

export default withTranslation()(SelectLangButttonAndDialog);