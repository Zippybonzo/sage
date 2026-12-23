/* eslint-disable */
const path = require("path");
const ReactRefreshTypeScript = require('react-refresh-typescript');
const isDevelopment = process.env.NODE_ENV !== 'production';

module.exports = {
    mode: isDevelopment ? 'development' : 'production',
    devServer: {
        compress: true,
        hot: true,
        port: 45991,
        client: {
            progress: true,
        },
        static: {
            directory: path.join(__dirname, '../static'),
        },
        proxy: [{ context: ['/api'], target: 'http://localhost:45990' }],
    },
    entry: ["./src/App.tsx"],
    output: {
        path: path.resolve(__dirname, "../static"),
        filename: "sage.js",
        assetModuleFilename: "assets/[hash][ext]",
    },
    resolve: {
        extensions: [".ts", ".tsx", ".js"],
        modules: [path.resolve(__dirname, "node_modules"), "node_modules"],
        alias: {
            "@sage/frontend": path.resolve(__dirname, "src/sdk"),
        },
    },
    module: {
        rules: [
            {
                // This package's ESM imports leave off file extensions
                test: /\.js$/,
                include: /material-color-utilities/,
                resolve: { fullySpecified: false },
            },
            {
                test: /\.tsx?$/,
                use: [
                    {
                      loader: require.resolve('ts-loader'),
                      options: {
                        getCustomTransformers: () => ({
                          before: [isDevelopment && ReactRefreshTypeScript()].filter(Boolean),
                        }),
                        transpileOnly: isDevelopment,
                      },
                    },
                  ],
                exclude: [
                    path.resolve(__dirname, "node_modules")
                ]
            },
            {
                test: /\.css$/,
                use: ["style-loader", "css-loader"]
            }
        ]
    }
};