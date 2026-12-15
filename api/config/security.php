<?php

return [

    /*
    | Admin sign-in second step (authenticator app code). Off by default for
    | this project: admins sign in with email and password only. Set
    | ADMIN_MFA_REQUIRED=true to require the authenticator code again.
    */
    'admin_mfa_required' => (bool) env('ADMIN_MFA_REQUIRED', false),

];
