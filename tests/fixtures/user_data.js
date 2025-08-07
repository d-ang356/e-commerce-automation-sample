const sharedPassword = process.env.STANDARDUSER_PASSWORD;
export const standardUser = {
    username: process.env.STANDARDUSER_USERNAME,
    password: sharedPassword
};
export const invalidUser = {
    username: 'invalid',
    password: 'wrongpassword'
};

export const lockedOutUser = {
    username: process.env.LOCKEDOUT_USER,
    password: sharedPassword,
    expectedLockedOutError: "Epic sadface: Sorry, this user has been locked out."
}