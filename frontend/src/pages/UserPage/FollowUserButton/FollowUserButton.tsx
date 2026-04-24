import React, { memo, ReactElement } from "react";
import { Button } from "@material-ui/core";
import { useTranslation } from "react-i18next";
import CircularProgress from "@material-ui/core/CircularProgress";

import { useUserPageStyles } from "../UserPageStyles";
import { useFollowUserButton } from "./useFollowUserButton";

const FollowUserButton = memo((): ReactElement => {
    const classes = useUserPageStyles();
    const { t } = useTranslation();
    const { handleFollow, isLoading } = useFollowUserButton();

    return (
        <Button
            className={classes.outlinedButton}
            onClick={handleFollow}
            color="primary"
            variant="outlined"
            size="large"
            disabled={isLoading}
        >
            {isLoading ? <CircularProgress size={20} color="inherit" /> : t("FOLLOW", { defaultValue: "Follow" })}
        </Button>
    );
});

export default FollowUserButton;
