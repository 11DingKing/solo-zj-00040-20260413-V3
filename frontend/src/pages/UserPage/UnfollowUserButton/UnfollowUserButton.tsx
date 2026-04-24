import React, { memo, ReactElement } from "react";
import { Button } from "@material-ui/core";
import CircularProgress from "@material-ui/core/CircularProgress";

import { useUserPageStyles } from "../UserPageStyles";
import { useUnfollowUserButton } from "./useUnfollowUserButton";

const UnfollowUserButton = memo((): ReactElement => {
    const classes = useUserPageStyles();
    const { btnText, handleFollow, onMouseOver, onMouseLeave, isLoading } = useUnfollowUserButton();

    return (
        <Button
            className={classes.primaryButton}
            onClick={handleFollow}
            onMouseOver={onMouseOver}
            onMouseLeave={onMouseLeave}
            color="primary"
            variant="contained"
            size="large"
            disabled={isLoading}
        >
            {isLoading ? <CircularProgress size={20} color="inherit" /> : btnText}
        </Button>
    );
});

export default UnfollowUserButton;
