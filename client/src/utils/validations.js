export  function SignupValidation(form){
    const errors = {};
    if(!form.name){
        errors.name = "Name is required";
    }

    if(!form.email){
        errors.email = "Email is required";
    }
    else if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)){
        errors.email = "Invalid email format";
    }

    if(!form.password){
        errors.password = "Password is required";
    }
    else if(form.password.length < 8){
        errors.password = "Password must be atleast 8 characters"
    }
    return errors;
}

export  function LoginValidation(form){
    const errors = {};
    if(!form.email){
        errors.email = "Email is required"
    }
    else if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)){
        errors.email = "Invalid email format";
    }
    if(!form.password){
        errors.password = "Password is required";
    }
    return errors;
}