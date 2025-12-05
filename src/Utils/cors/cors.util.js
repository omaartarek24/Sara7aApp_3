export function corsOption()
{
    const whitelist = process.env.WHITELIST.split(",");
    const corsOption = {
        origin: function (origin, callback)
        {
            if(!origin)
            {
                return callback(null, true);
            }
            if (whitelist.includes(origin))
            {
                callback(null, true);
            }
            else
            {
                callback(new Error("Not allowed by CORS"));
            }
        },
        methods: ["GET", "POST", "PUT", "DELETE"],
    };

    return corsOption;
}