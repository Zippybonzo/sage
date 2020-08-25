interface UserInfo {
    username : string;
    userid : number;

    retrieveTime : number;
    groups? : string[];
    editCount? : number;
}

export default UserInfo;