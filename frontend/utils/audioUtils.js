// Convert recorded audio Blob into Base64
export function audioToBase64(blob) {

    return new Promise((resolve, reject) => {

        const reader = new FileReader();


        reader.onloadend = () => {

            const base64 =
                reader.result.split(",")[1];

            resolve(base64);

        };


        reader.onerror = () => {

            reject(
                new Error("Unable to convert audio")
            );

        };


        reader.readAsDataURL(blob);

    });

}