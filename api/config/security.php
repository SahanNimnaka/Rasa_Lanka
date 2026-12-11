<?php

return [

    /*
    | Admin sign-in second step (authenticator app code). Off by default for
    | this project: admins sign in with email and password only. Set
    | ADMIN_MFA_REQUIRED=true to require the authenticator code again.
    */
    'admin_mfa_required' => (bool) env('ADMIN_MFA_REQUIRED', false),

    /*
    | Customer email verification before login. Off by default: new
    | customers can log in right after signing up. Set
    | CUSTOMER_EMAIL_VERIFICATION_REQUIRED=true to require the email link.
    */
    'customer_email_verification_required' => (bool) env('CUSTOMER_EMAIL_VERIFICATION_REQUIRED', false),
];
